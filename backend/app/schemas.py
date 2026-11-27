"""Pydantic schemas: strict input validation for the business assessment."""
from __future__ import annotations

from enum import Enum

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from .services.sanitize import clean_text


class Department(str, Enum):
    sales = "sales"
    marketing = "marketing"
    customer_service = "customer_service"
    finance = "finance"
    human_resources = "human_resources"
    operations = "operations"
    it = "it"
    procurement = "procurement"
    executive = "executive"


class ProcessCategory(str, Enum):
    data_entry = "data_entry"
    document_processing = "document_processing"
    customer_inquiry = "customer_inquiry"
    reporting = "reporting"
    approval_workflow = "approval_workflow"
    scheduling = "scheduling"
    reconciliation = "reconciliation"
    communication = "communication"
    lead_management = "lead_management"
    content_creation = "content_creation"
    it_support = "it_support"
    onboarding = "onboarding"


class RevenueRange(str, Enum):
    under_1m = "under_1m"
    r1m_10m = "1m_10m"
    r10m_50m = "10m_50m"
    r50m_250m = "50m_250m"
    r250m_1b = "250m_1b"
    over_1b = "over_1b"


class Compliance(str, Enum):
    gdpr = "GDPR"
    pipeda = "PIPEDA"
    hipaa = "HIPAA"
    sox = "SOX"
    pci_dss = "PCI-DSS"
    iso27001 = "ISO 27001"
    soc2 = "SOC 2"
    eu_ai_act = "EU AI Act"
    none = "None"


def _clean_list(values: list[str], max_items: int, max_len: int) -> list[str]:
    out: list[str] = []
    for v in values[:max_items]:
        c = clean_text(v, max_len)
        if c and c not in out:
            out.append(c)
    return out


class ProcessInput(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    name: str = Field(min_length=2, max_length=120)
    department: Department
    category: ProcessCategory
    description: str = Field(default="", max_length=1000)
    monthly_volume: float = Field(ge=0, le=10_000_000, description="Transactions per month")
    avg_minutes_per_transaction: float = Field(ge=0, le=10_000)
    hourly_cost: float | None = Field(default=None, ge=0, le=2_000, description="Fully loaded cost per hour; falls back to company default")
    error_rate_pct: float = Field(default=0, ge=0, le=100)
    systems_involved: list[str] = Field(default_factory=list, max_length=20)

    @field_validator("name", "description")
    @classmethod
    def _clean(cls, v: str) -> str:
        return clean_text(v, 1000)

    @field_validator("systems_involved")
    @classmethod
    def _clean_systems(cls, v: list[str]) -> list[str]:
        return _clean_list(v, 20, 60)


class AssessmentInput(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    company_name: str = Field(min_length=2, max_length=160)
    industry: str = Field(min_length=2, max_length=80)
    employees: int = Field(ge=1, le=5_000_000)
    revenue_range: RevenueRange
    departments: list[Department] = Field(min_length=1, max_length=9)
    existing_systems: list[str] = Field(default_factory=list, max_length=40)
    processes: list[ProcessInput] = Field(min_length=1, max_length=50)
    default_hourly_cost: float = Field(gt=0, le=2_000)
    bottlenecks: list[str] = Field(default_factory=list, max_length=20)
    technology_readiness: int = Field(ge=1, le=5, description="1 = paper/manual, 5 = cloud-native with APIs")
    data_availability: int = Field(ge=1, le=5, description="1 = scattered/unstructured, 5 = clean, centralised")
    compliance_requirements: list[Compliance] = Field(default_factory=list, max_length=9)
    handles_personal_data: bool = False
    cash_realization_pct: float = Field(
        default=25,
        ge=0,
        le=100,
        description="Share of released labour capacity the business expects to convert into actual cash savings",
    )

    @field_validator("company_name", "industry")
    @classmethod
    def _clean(cls, v: str) -> str:
        cleaned = clean_text(v, 160)
        if len(cleaned) < 2:
            raise ValueError("must contain at least 2 visible characters")
        return cleaned

    @field_validator("existing_systems")
    @classmethod
    def _systems(cls, v: list[str]) -> list[str]:
        return _clean_list(v, 40, 60)

    @field_validator("bottlenecks")
    @classmethod
    def _bottlenecks(cls, v: list[str]) -> list[str]:
        return _clean_list(v, 20, 300)

    @model_validator(mode="after")
    def _process_departments(self) -> "AssessmentInput":
        depts = set(self.departments)
        for p in self.processes:
            if p.department not in depts:
                self.departments.append(p.department)
                depts.add(p.department)
        return self


class ApprovalDecision(BaseModel):
    model_config = ConfigDict(extra="forbid")
    decision: str = Field(pattern="^(approve|reject)$")
    decided_by: str = Field(min_length=2, max_length=120)
    note: str = Field(default="", max_length=500)


class DispatchRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    action: str = Field(default="send_roadmap_to_n8n", pattern="^(send_roadmap_to_n8n|send_email_report)$")
    recipient: str | None = Field(default=None, max_length=254, pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
    requested_by: str = Field(default="demo-user", min_length=2, max_length=120)
