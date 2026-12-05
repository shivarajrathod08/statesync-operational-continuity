package com.statesync.controller;

import com.statesync.dto.StateSyncDtos.FraudCaseDto;
import com.statesync.service.CaseCatalogService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/cases")
public class CaseController {

    private final CaseCatalogService caseCatalogService;

    public CaseController(CaseCatalogService caseCatalogService) {
        this.caseCatalogService = caseCatalogService;
    }

    @GetMapping
    public List<FraudCaseDto> listCases() {
        return caseCatalogService.listCases();
    }

    @GetMapping("/{caseId}")
    public ResponseEntity<FraudCaseDto> getCase(@PathVariable String caseId) {
        FraudCaseDto fc = caseCatalogService.getCase(caseId);
        return fc != null ? ResponseEntity.ok(fc) : ResponseEntity.notFound().build();
    }
}
