package com.statesync.ws;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import java.io.IOException;
import java.net.URI;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArraySet;

@Component
public class WorkspaceWebSocketHandler extends TextWebSocketHandler {

    private final Map<String, Set<WebSocketSession>> caseSessions = new ConcurrentHashMap<>();
    private final ObjectMapper objectMapper;

    public WorkspaceWebSocketHandler(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    @Override
    public void afterConnectionEstablished(WebSocketSession session) {
        String caseId = extractCaseId(session);
        caseSessions.computeIfAbsent(caseId, k -> new CopyOnWriteArraySet<>()).add(session);
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        String caseId = extractCaseId(session);
        Set<WebSocketSession> sessions = caseSessions.get(caseId);
        if (sessions != null) {
            sessions.remove(session);
        }
    }

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) {
        // Relay client-originated Yjs awareness or delta frames to sibling devices on the same case
        String caseId = extractCaseId(session);
        Set<WebSocketSession> sessions = caseSessions.get(caseId);
        if (sessions == null) return;

        for (WebSocketSession target : sessions) {
            if (target.isOpen() && !target.getId().equals(session.getId())) {
                try {
                    synchronized (target) {
                        target.sendMessage(message);
                    }
                } catch (IOException ignored) {
                }
            }
        }
    }

    public void broadcastEvent(String caseId, String type, Object payload) {
        Set<WebSocketSession> sessions = caseSessions.get(caseId);
        if (sessions == null || sessions.isEmpty()) return;

        try {
            String json = objectMapper.writeValueAsString(Map.of(
                    "type", type,
                    "caseId", caseId,
                    "timestamp", java.time.Instant.now().toString(),
                    "payload", payload
            ));
            TextMessage msg = new TextMessage(json);
            for (WebSocketSession target : sessions) {
                if (target.isOpen()) {
                    synchronized (target) {
                        target.sendMessage(msg);
                    }
                }
            }
        } catch (IOException ignored) {
        }
    }

    private String extractCaseId(WebSocketSession session) {
        URI uri = session.getUri();
        if (uri == null || uri.getPath() == null) return "default";
        String path = uri.getPath();
        int idx = path.lastIndexOf('/');
        return idx >= 0 ? path.substring(idx + 1) : "default";
    }
}
