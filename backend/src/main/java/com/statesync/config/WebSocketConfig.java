package com.statesync.config;

import com.statesync.ws.WorkspaceWebSocketHandler;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.socket.config.annotation.EnableWebSocket;
import org.springframework.web.socket.config.annotation.WebSocketConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketHandlerRegistry;

@Configuration
@EnableWebSocket
public class WebSocketConfig implements WebSocketConfigurer {

    private final WorkspaceWebSocketHandler workspaceWebSocketHandler;

    public WebSocketConfig(WorkspaceWebSocketHandler workspaceWebSocketHandler) {
        this.workspaceWebSocketHandler = workspaceWebSocketHandler;
    }

    @Override
    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        registry.addHandler(workspaceWebSocketHandler, "/ws/workspace/*")
                .setAllowedOriginPatterns("*");
    }
}
