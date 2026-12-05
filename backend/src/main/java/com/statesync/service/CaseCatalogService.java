package com.statesync.service;

import com.statesync.dto.StateSyncDtos.*;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class CaseCatalogService {

    private final Map<String, FraudCaseDto> cases = new ConcurrentHashMap<>();

    public CaseCatalogService() {
        seedCases();
    }

    public List<FraudCaseDto> listCases() {
        return new ArrayList<>(cases.values()).stream()
                .sorted((a, b) -> Integer.compare(b.riskScore(), a.riskScore()))
                .toList();
    }

    public FraudCaseDto getCase(String caseId) {
        return cases.get(caseId);
    }

    public FraudCaseDto updateCaseFields(String caseId, String status, String assignedAnalyst, String lastActivity) {
        FraudCaseDto existing = cases.get(caseId);
        if (existing == null) return null;
        FraudCaseDto updated = new FraudCaseDto(
                existing.id(),
                existing.caseCode(),
                existing.customerName(),
                existing.entityId(),
                existing.accountNumber(),
                existing.kycTier(),
                existing.location(),
                existing.transactionAmountInr(),
                existing.riskScore(),
                existing.priority(),
                status != null ? status : existing.status(),
                assignedAnalyst != null ? assignedAnalyst : existing.assignedAnalyst(),
                lastActivity != null ? lastActivity : existing.lastActivity(),
                existing.description(),
                existing.transactions(),
                existing.evidenceItems(),
                existing.riskSignals()
        );
        cases.put(caseId, updated);
        return updated;
    }

    private void seedCases() {
        List<TransactionItem> txns4821 = List.of(
                new TransactionItem(
                        "TXN-9041",
                        "05 Dec 2026 02:14 IST",
                        "IN-8841-9022",
                        "HDFC-992104 (Kaveri Trading Co)",
                        "Kaveri Trading Co",
                        "IMPS",
                        640000L,
                        96,
                        "Flagged",
                        List.of("EV-101", "EV-104")
                ),
                new TransactionItem(
                        "TXN-9042",
                        "05 Dec 2026 02:16 IST",
                        "IN-8841-9022",
                        "ICIC-441890 (Vayu Infra LLP)",
                        "Vayu Infra LLP",
                        "RTGS",
                        520000L,
                        92,
                        "Flagged",
                        List.of("EV-101", "EV-108")
                ),
                new TransactionItem(
                        "TXN-9045",
                        "05 Dec 2026 02:23 IST",
                        "IN-8841-9022",
                        "AXIS-770312 (Solaris Shell Acc)",
                        "Solaris Shell Acc",
                        "IMPS",
                        410000L,
                        88,
                        "Under Review",
                        List.of("EV-104", "EV-109")
                ),
                new TransactionItem(
                        "TXN-9048",
                        "05 Dec 2026 02:39 IST",
                        "IN-8841-9022",
                        "SBIN-309128 (Narmada Logistics)",
                        "Narmada Logistics",
                        "NEFT",
                        270000L,
                        79,
                        "Monitored",
                        List.of("EV-112")
                )
        );

        List<EvidenceItem> ev4821 = List.of(
                new EvidenceItem("EV-101", "IP Geo-Velocity Log", "Device/Network", "Verified", "2.4 MB", "13:14 IST",
                        "Session jumped from Mumbai ASN-55836 to Frankfurt proxy exit within 11 minutes prior to IMPS batch.", "TXN-9041"),
                new EvidenceItem("EV-104", "Beneficiary PAN Mismatch", "KYC/Identity", "Verified", "1.1 MB", "13:16 IST",
                        "Kaveri Trading Co PAN entity registration timestamp is 4 days old; GSTIN inactive.", "TXN-9041"),
                new EvidenceItem("EV-108", "Device Fingerprint Hash (dfp_88a1c)", "Device/Network", "Verified", "418 KB", "13:17 IST",
                        "Hardware canvas hash matches 3 previously frozen mule accounts in Western Region cluster.", "TXN-9042"),
                new EvidenceItem("EV-109", "Off-Hours RTGS Settlement Trace", "Transaction Logs", "Pending Sync", "890 KB", "13:19 IST",
                        "Sequential ₹4.1L+ pass-through transfers structured just beneath automated threshold escalation.", "TXN-9045"),
                new EvidenceItem("EV-112", "Beneficiary Onboarding Velocity Audit", "KYC/Identity", "Verified", "620 KB", "13:20 IST",
                        "4 new beneficiaries added within 18 minutes via newly rotated API token.", "TXN-9048"),
                new EvidenceItem("EV-115", "Merchant Settlement Pool Reconciliation", "Transaction Logs", "Verified", "1.6 MB", "13:22 IST",
                        "Net exposure across split channels totals ₹18,40,000 before debit lien placement.", "TXN-9041")
        );

        List<RiskSignal> signals4821 = List.of(
                new RiskSignal("SIG-1", "Velocity Spike (4.8x Baseline)", "Critical", "14 rapid-fire transfers within a 9-minute window.", "4.8x"),
                new RiskSignal("SIG-2", "New Beneficiary Cluster", "Critical", "4 unverified counterparties added immediately before transfer.", "4 accs"),
                new RiskSignal("SIG-3", "Off-Hours RTGS/IMPS Window", "High", "Out-of-pattern 02:14–02:39 IST corporate treasury disbursement.", "02:14 IST"),
                new RiskSignal("SIG-4", "Device Fingerprint Overlap", "High", "Shared device hash dfp_88a1c linked to frozen mule pool.", "3 matches")
        );

        cases.put("fraud-case-4821", new FraudCaseDto(
                "fraud-case-4821",
                "FRD-4821",
                "Vikramaditya Holdings Pvt Ltd",
                "ENT-4410",
                "IN-8841-9022",
                "KYC Tier 2",
                "Mumbai, IN",
                1840000L,
                94,
                "P1",
                "Under Review",
                "Analyst 17",
                "2m ago",
                "Structured mule-account layering and rapid IMPS/RTGS pass-through transfers across 4 newly linked beneficiary entities during off-hours settlement window.",
                txns4821,
                ev4821,
                signals4821
        ));

        cases.put("fraud-case-4819", new FraudCaseDto(
                "fraud-case-4819",
                "FRD-4819",
                "Meera Enterprises",
                "ENT-4392",
                "IN-7712-4501",
                "KYC Tier 1",
                "Bengaluru, IN",
                4275000L,
                89,
                "P1",
                "Escalated",
                "Analyst 22",
                "9m ago",
                "High-value RTGS round-tripping across shell import/export corridors with anomalous forex settlement variance.",
                List.of(
                        new TransactionItem("TXN-8891", "05 Dec 2026 01:40 IST", "IN-7712-4501", "YESB-220194 (Deccan Exports)", "Deccan Exports", "RTGS", 2450000L, 91, "Flagged", List.of("EV-201")),
                        new TransactionItem("TXN-8892", "05 Dec 2026 01:55 IST", "IN-7712-4501", "KOTK-918231 (Aether Traders)", "Aether Traders", "RTGS", 1825000L, 86, "Flagged", List.of("EV-202"))
                ),
                List.of(
                        new EvidenceItem("EV-201", "SWIFT/RTGS Remittance Trace", "Transaction Logs", "Verified", "3.1 MB", "12:50 IST", "Round-trip invoice duplication flagged.", "TXN-8891"),
                        new EvidenceItem("EV-202", "Director DIN Cross-Link", "KYC/Identity", "Verified", "740 KB", "12:55 IST", "Common authorized signatory across sender and beneficiary.", "TXN-8892")
                ),
                List.of(
                        new RiskSignal("SIG-21", "Round-Trip Settlement", "Critical", "Funds cycled through 2 shell corridors in 45 mins.", "₹42.75L")
                )
        ));

        cases.put("fraud-case-4804", new FraudCaseDto(
                "fraud-case-4804",
                "FRD-4804",
                "Zenith Logistics LLP",
                "ENT-4208",
                "IN-5519-8834",
                "KYC Tier 2",
                "Delhi NCR, IN",
                915000L,
                76,
                "P2",
                "Pending Info",
                "Analyst 17",
                "24m ago",
                "Split UPI merchant payout anomalies and mismatched GST invoice ledger references across regional hubs.",
                List.of(
                        new TransactionItem("TXN-8710", "04 Dec 2026 22:18 IST", "IN-5519-8834", "ICIC-102938 (NorthStar Fleet)", "NorthStar Fleet", "IMPS", 915000L, 76, "Under Review", List.of("EV-301"))
                ),
                List.of(
                        new EvidenceItem("EV-301", "Merchant Payout Ledger", "Transaction Logs", "Pending Sync", "1.2 MB", "12:15 IST", "Awaiting regional hub reconciliation.", "TXN-8710")
                ),
                List.of(
                        new RiskSignal("SIG-31", "Split Invoice Threshold", "High", "Multiple sub-₹2L payouts to single fleet aggregator.", "6 txns")
                )
        ));

        cases.put("fraud-case-4798", new FraudCaseDto(
                "fraud-case-4798",
                "FRD-4798",
                "Arjun Kapoor",
                "ENT-4119",
                "IN-3302-6612",
                "KYC Tier 3",
                "Pune, IN",
                1460000L,
                68,
                "P3",
                "Triaged",
                "Analyst 31",
                "1h ago",
                "SIM-swap indicator preceding high-value NEFT beneficiary addition on retail wealth account.",
                List.of(
                        new TransactionItem("TXN-8604", "04 Dec 2026 19:05 IST", "IN-3302-6612", "HDFC-558291 (Rohan Verma)", "Rohan Verma", "NEFT", 1460000L, 68, "Monitored", List.of("EV-401"))
                ),
                List.of(
                        new EvidenceItem("EV-401", "Telco IMSI Change Alert", "Device/Network", "Verified", "310 KB", "11:42 IST", "Carrier SIM re-issued 3 hours prior to NEFT beneficiary registration.", "TXN-8604")
                ),
                List.of(
                        new RiskSignal("SIG-41", "Recent SIM Swap", "Medium", "IMSI mismatch detected by carrier telemetry hook.", "3h delta")
                )
        ));

        cases.put("fraud-case-4791", new FraudCaseDto(
                "fraud-case-4791",
                "FRD-4791",
                "Apex Retail Corp",
                "ENT-3980",
                "IN-1190-7745",
                "KYC Tier 1",
                "Hyderabad, IN",
                680000L,
                42,
                "P4",
                "Resolved",
                "Analyst 22",
                "3h ago",
                "False-positive seasonal vendor batch disbursement verified with corporate treasury dual-signoff.",
                List.of(
                        new TransactionItem("TXN-8501", "04 Dec 2026 16:30 IST", "IN-1190-7745", "SBIN-990123 (Deccan Packaging)", "Deccan Packaging", "NEFT", 680000L, 42, "Cleared", List.of())
                ),
                List.of(),
                List.of()
        ));
    }
}
