use crate::governance_models::{
    ActivityEvent, ChangeRequest, DocumentRevision, FieldDiff, FilingMilestone, GovernanceState,
    Project, ReleaseTag, TeamMember,
};

pub fn default_projects() -> Vec<Project> {
    vec![
        Project {
            id: "proj_1".to_string(),
            code: "PRJ-1".to_string(),
            name: "FY 2031 Core Facility Carbon Audit".to_string(),
            team_name: "Team 1 - Power & Thermal".to_string(),
            description: "Scope 1 and 2 facility MRV, cap compliance, and SPE-GRK offset reconciliation.".to_string(),
            status: "active".to_string(),
            member_ids: vec![
                "usr_admin_1".to_string(),
                "usr_auditor_1".to_string(),
                "usr_viewer_1".to_string(),
            ],
            merged_into: None,
            created_by: "Raka Pratama".to_string(),
            created_at: "2031-12-01T08:00:00Z".to_string(),
        },
        Project {
            id: "proj_2".to_string(),
            code: "PRJ-2".to_string(),
            name: "FY 2031 Supply Chain & Logistics MRV".to_string(),
            team_name: "Team 2 - Fleet & Freight".to_string(),
            description: "Upstream diesel fleet logs, supplier invoices, and Scope 3 logistics emissions.".to_string(),
            status: "active".to_string(),
            member_ids: vec!["usr_admin_1".to_string(), "usr_auditor_2".to_string()],
            merged_into: None,
            created_by: "Raka Pratama".to_string(),
            created_at: "2031-12-05T09:00:00Z".to_string(),
        },
    ]
}

fn ms(pid: &str, step_id: &str, label: &str, owner: &str, status: &str, by: Option<&str>, at: Option<&str>, detail: &str) -> FilingMilestone {
    FilingMilestone {
        step_id: step_id.to_string(),
        project_id: pid.to_string(),
        label: label.to_string(),
        owner_role: owner.to_string(),
        status: status.to_string(),
        completed_by: by.map(String::from),
        completed_at: at.map(String::from),
        detail: detail.to_string(),
    }
}

pub fn default_governance_state() -> GovernanceState {
    GovernanceState {
        active_user_id: "usr_admin_1".to_string(),
        projects: default_projects(),
        members: vec![
            TeamMember {
                id: "usr_admin_1".to_string(), name: "Raka Pratama".to_string(),
                email: "raka.pratama@nusantara-energy.co.id".to_string(), role: "admin".to_string(),
                title: "VP Carbon Compliance".to_string(), avatar_initials: "RP".to_string(),
                invite_status: "active".to_string(), invited_by: "Workspace Owner".to_string(),
                invited_at: "2031-12-01T08:00:00Z".to_string(),
                active_task: Some("Reviewing Project 1 CR #2 & Project 2 CR #3".to_string()),
                last_active_at: "2031-12-18T09:42:00Z".to_string(),
            },
            TeamMember {
                id: "usr_auditor_1".to_string(), name: "Siti Rahayu".to_string(),
                email: "siti.rahayu@nusantara-energy.co.id".to_string(), role: "auditor".to_string(),
                title: "Senior MRV Auditor (Team 1)".to_string(), avatar_initials: "SR".to_string(),
                invite_status: "active".to_string(), invited_by: "Raka Pratama".to_string(),
                invited_at: "2031-12-03T10:15:00Z".to_string(),
                active_task: Some("Attaching SPE-GRK offset certificate to Project 1".to_string()),
                last_active_at: "2031-12-18T09:30:00Z".to_string(),
            },
            TeamMember {
                id: "usr_auditor_2".to_string(), name: "Hendra Wijaya".to_string(),
                email: "hendra.wijaya@nusantara-energy.co.id".to_string(), role: "auditor".to_string(),
                title: "Logistics MRV Analyst (Team 2)".to_string(), avatar_initials: "HW".to_string(),
                invite_status: "active".to_string(), invited_by: "Raka Pratama".to_string(),
                invited_at: "2031-12-05T09:30:00Z".to_string(),
                active_task: Some("Reconciling Q4 diesel freight manifests on Project 2".to_string()),
                last_active_at: "2031-12-18T09:20:00Z".to_string(),
            },
            TeamMember {
                id: "usr_viewer_1".to_string(), name: "Budi Santoso".to_string(),
                email: "budi.santoso@external-verifier.org".to_string(), role: "viewer".to_string(),
                title: "External Assurance Observer".to_string(), avatar_initials: "BS".to_string(),
                invite_status: "active".to_string(), invited_by: "Raka Pratama".to_string(),
                invited_at: "2031-12-10T14:20:00Z".to_string(),
                active_task: Some("Inspecting Project 1 provenance trail".to_string()),
                last_active_at: "2031-12-18T08:55:00Z".to_string(),
            },
            TeamMember {
                id: "usr_pending_1".to_string(), name: "Dewi Lestari".to_string(),
                email: "dewi.lestari@nusantara-energy.co.id".to_string(), role: "auditor".to_string(),
                title: "Carbon Offset Analyst".to_string(), avatar_initials: "DL".to_string(),
                invite_status: "pending".to_string(), invited_by: "Raka Pratama".to_string(),
                invited_at: "2031-12-18T08:10:00Z".to_string(),
                active_task: None, last_active_at: "2031-12-18T08:10:00Z".to_string(),
            },
        ],
        revisions: vec![
            DocumentRevision {
                hash: "b4d82f1".to_string(), parent_hash: None, project_id: "proj_2".to_string(),
                target_id: "doc_logistics_2031".to_string(), target_title: "Q4_Fleet_Diesel_Manifest_2031.xlsx".to_string(),
                author_id: "usr_auditor_2".to_string(), author_name: "Hendra Wijaya".to_string(), author_role: "auditor".to_string(),
                timestamp: "2031-12-18T09:10:00Z".to_string(), change_type: "init".to_string(),
                message: "Initial Scope 3 fleet diesel manifest extraction (Team 2)".to_string(),
                diffs: vec![FieldDiff {
                    field_key: "fleet_diesel_tco2e".to_string(), field_label: "Fleet Diesel Emissions".to_string(),
                    before_value: "0".to_string(), after_value: "4,820".to_string(),
                    unit: "tCO2e".to_string(), source_ref: "Q4_Fleet_Diesel_Manifest_2031.xlsx".to_string(),
                }],
                status: "committed".to_string(), change_request_id: None,
            },
            DocumentRevision {
                hash: "c7a91e2".to_string(), parent_hash: Some("a1f40b9".to_string()), project_id: "proj_1".to_string(),
                target_id: "art_nusantara_2031".to_string(), target_title: "PT_Nusantara_Carbon_Audit_2031.pdf".to_string(),
                author_id: "usr_auditor_1".to_string(), author_name: "Siti Rahayu".to_string(), author_role: "auditor".to_string(),
                timestamp: "2031-12-18T08:45:00Z".to_string(), change_type: "fix".to_string(),
                message: "Reconciled Unit A heat-rate intensity drift across Format B p.3".to_string(),
                diffs: vec![FieldDiff {
                    field_key: "unit_a_intensity".to_string(), field_label: "Unit A Coal Intensity".to_string(),
                    before_value: "0.985".to_string(), after_value: "1.073".to_string(),
                    unit: "tCO2e/MWh".to_string(), source_ref: "PT_Nusantara_Carbon_Audit_2031.pdf (p.3)".to_string(),
                }],
                status: "committed".to_string(), change_request_id: Some("cr_unit_a_2031".to_string()),
            },
            DocumentRevision {
                hash: "a1f40b9".to_string(), parent_hash: None, project_id: "proj_1".to_string(),
                target_id: "art_nusantara_2031".to_string(), target_title: "PT_Nusantara_Carbon_Audit_2031.pdf".to_string(),
                author_id: "usr_admin_1".to_string(), author_name: "Raka Pratama".to_string(), author_role: "admin".to_string(),
                timestamp: "2031-12-17T16:10:00Z".to_string(), change_type: "init".to_string(),
                message: "Initial MindSpore extraction & FY 2031 baseline draft".to_string(),
                diffs: vec![FieldDiff {
                    field_key: "cems_verified_tco2e".to_string(), field_label: "Scope 1 & 2 Emissions".to_string(),
                    before_value: "38,420".to_string(), after_value: "43,650".to_string(),
                    unit: "tCO2e".to_string(), source_ref: "PT_Nusantara_Carbon_Audit_2031.pdf (p.1)".to_string(),
                }],
                status: "committed".to_string(), change_request_id: None,
            },
        ],
        change_requests: vec![
            ChangeRequest {
                id: "cr_fleet_ef_2031".to_string(), pr_number: 3, project_id: "proj_2".to_string(),
                target_id: "doc_logistics_2031".to_string(), target_title: "Q4_Fleet_Diesel_Manifest_2031.xlsx".to_string(),
                base_hash: "b4d82f1".to_string(),
                title: "Fix biodiesel B35 blend emission factor for Q4 freight fleet".to_string(),
                description: "Corrects pure diesel factor (2.68 kg/L) to B35 blend factor (2.31 kg/L) per supplier fuel receipts, lowering Scope 3 fleet total from 4,820 to 4,155 tCO2e.".to_string(),
                change_type: "fix".to_string(),
                author_id: "usr_auditor_2".to_string(), author_name: "Hendra Wijaya".to_string(), author_role: "auditor".to_string(),
                status: "open".to_string(),
                diffs: vec![
                    FieldDiff {
                        field_key: "diesel_ef".to_string(), field_label: "Fleet Diesel Factor".to_string(),
                        before_value: "2.68".to_string(), after_value: "2.31".to_string(),
                        unit: "kgCO2/L".to_string(), source_ref: "B35 Fuel Supplier Invoice #881".to_string(),
                    },
                    FieldDiff {
                        field_key: "fleet_diesel_tco2e".to_string(), field_label: "Scope 3 Fleet Total".to_string(),
                        before_value: "4,820".to_string(), after_value: "4,155".to_string(),
                        unit: "tCO2e".to_string(), source_ref: "Q4_Fleet_Diesel_Manifest_2031.xlsx".to_string(),
                    },
                ],
                reviewer_id: None, reviewer_name: None, review_comment: None, merged_commit_hash: None,
                created_at: "2031-12-18T09:20:00Z".to_string(), updated_at: "2031-12-18T09:20:00Z".to_string(),
            },
            ChangeRequest {
                id: "cr_spe_grk_2031".to_string(), pr_number: 2, project_id: "proj_1".to_string(),
                target_id: "art_nusantara_2031".to_string(), target_title: "PT_Nusantara_Carbon_Audit_2031.pdf".to_string(),
                base_hash: "c7a91e2".to_string(),
                title: "Attach 2,150 tCO2e SPE-GRK offset to restore Cap Covenant PASS".to_string(),
                description: "Covers the 2,150 tCO2e uncovered excess above the 39,500 tCO2e cap via IDXCarbon SPE-GRK at Rp 24,500/t, saving Rp 11.8M in FY 2031.".to_string(),
                change_type: "update".to_string(),
                author_id: "usr_auditor_1".to_string(), author_name: "Siti Rahayu".to_string(), author_role: "auditor".to_string(),
                status: "open".to_string(),
                diffs: vec![
                    FieldDiff {
                        field_key: "idxcarbon_offset_tco2e".to_string(), field_label: "Retired Offset Certificates".to_string(),
                        before_value: "2,000".to_string(), after_value: "4,150".to_string(),
                        unit: "tCO2e".to_string(), source_ref: "IDXCarbon SPE-GRK Batch #2031-Q4".to_string(),
                    },
                    FieldDiff {
                        field_key: "covenant_status".to_string(), field_label: "Cap Covenant Status".to_string(),
                        before_value: "FAIL (Rp 64.5M tax)".to_string(), after_value: "PASS (Rp 52.7M offset)".to_string(),
                        unit: "status".to_string(), source_ref: "PT_Nusantara_Carbon_Audit_2031.pdf (p.1)".to_string(),
                    },
                ],
                reviewer_id: None, reviewer_name: None, review_comment: None, merged_commit_hash: None,
                created_at: "2031-12-18T09:30:00Z".to_string(), updated_at: "2031-12-18T09:30:00Z".to_string(),
            },
        ],
        activity_feed: vec![
            ActivityEvent {
                id: "ev_4".to_string(), project_id: "proj_2".to_string(),
                actor_id: "usr_auditor_2".to_string(), actor_name: "Hendra Wijaya".to_string(), actor_role: "auditor".to_string(),
                action: "opened_cr".to_string(), target_id: Some("doc_logistics_2031".to_string()),
                target_title: Some("Q4_Fleet_Diesel_Manifest_2031.xlsx".to_string()), commit_hash: Some("b4d82f1".to_string()),
                summary: "Opened CR #3 on Project 2 (B35 fleet diesel factor correction)".to_string(),
                timestamp: "2031-12-18T09:20:00Z".to_string(),
            },
            ActivityEvent {
                id: "ev_3".to_string(), project_id: "proj_1".to_string(),
                actor_id: "usr_auditor_1".to_string(), actor_name: "Siti Rahayu".to_string(), actor_role: "auditor".to_string(),
                action: "opened_cr".to_string(), target_id: Some("art_nusantara_2031".to_string()),
                target_title: Some("PT_Nusantara_Carbon_Audit_2031.pdf".to_string()), commit_hash: Some("c7a91e2".to_string()),
                summary: "Opened CR #2 on Project 1 (attach 2,150 tCO2e SPE-GRK offset)".to_string(),
                timestamp: "2031-12-18T09:30:00Z".to_string(),
            },
            ActivityEvent {
                id: "ev_2".to_string(), project_id: "proj_1".to_string(),
                actor_id: "usr_admin_1".to_string(), actor_name: "Raka Pratama".to_string(), actor_role: "admin".to_string(),
                action: "merged_cr".to_string(), target_id: Some("art_nusantara_2031".to_string()),
                target_title: Some("PT_Nusantara_Carbon_Audit_2031.pdf".to_string()), commit_hash: Some("c7a91e2".to_string()),
                summary: "Approved & merged CR #1 on Project 1 (Unit A intensity reconciliation)".to_string(),
                timestamp: "2031-12-18T08:45:00Z".to_string(),
            },
        ],
        milestones: vec![
            ms("proj_1", "ingestion", "Evidence Extraction", "auditor", "completed", Some("Raka Pratama"), Some("2031-12-17T16:10:00Z"), "FY 2030 & FY 2031 parsed"),
            ms("proj_1", "reconciliation", "Cross-Format Audit", "auditor", "completed", Some("Siti Rahayu"), Some("2031-12-18T08:45:00Z"), "Commit c7a91e2 reconciled drift"),
            ms("proj_1", "offset_resolution", "Cap Breach Resolution", "admin", "in_progress", None, None, "Awaiting Admin merge on CR #2"),
            ms("proj_1", "admin_signoff", "Admin Verification Lock", "admin", "pending", None, None, "Step 2 Admin sign-off on PDF"),
            ms("proj_1", "release_tag", "Official Filing Release", "admin", "pending", None, None, "Immutable filing tag"),
            ms("proj_2", "ingestion", "Fleet Manifest Extraction", "auditor", "completed", Some("Hendra Wijaya"), Some("2031-12-18T09:10:00Z"), "Q4 diesel logs parsed"),
            ms("proj_2", "reconciliation", "Fuel Factor Audit", "admin", "in_progress", None, None, "Awaiting Admin merge on CR #3"),
            ms("proj_2", "offset_resolution", "Supplier Scope 3 Check", "auditor", "pending", None, None, "Pending supplier invoices"),
            ms("proj_2", "admin_signoff", "Admin Verification Lock", "admin", "pending", None, None, "Step 2 Admin sign-off"),
            ms("proj_2", "release_tag", "Official Filing Release", "admin", "pending", None, None, "Immutable filing tag"),
        ],
        releases: vec![ReleaseTag {
            id: "rel_fy2030".to_string(), tag_name: "FY2030-VERIFIED-v1.0".to_string(),
            commit_hash: "a1f40b9".to_string(), target_id: "doc_nusantara_2030".to_string(),
            target_title: "PT_Nusantara_Carbon_Finance_2030.pdf".to_string(),
            created_by: "Raka Pratama".to_string(), created_at: "2031-03-28T11:00:00Z".to_string(),
            notes: "Baseline FY 2030 filing verified within 39,500 tCO2e cap.".to_string(),
        }],
        team_transfers: vec![],
    }
}
