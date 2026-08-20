from sqlalchemy import (
    Column, String, Boolean, Integer,
    DateTime, ForeignKey, Text, Float
)
from sqlalchemy.dialects.postgresql import UUID, JSONB, ARRAY
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import relationship
from datetime import datetime
import uuid

Base = declarative_base()


def generate_uuid():
    return str(uuid.uuid4())


class User(Base):
    __tablename__ = "users"

    id = Column(UUID(as_uuid=False), primary_key=True, default=generate_uuid)
    email = Column(String(255), unique=True, nullable=False, index=True)
    full_name = Column(String(255), nullable=False)
    role = Column(String(50), nullable=False, default="clinician")
    password_hash = Column(String(255), nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    cases = relationship("Case", back_populates="created_by_user")

    def __repr__(self):
        return f"<User {self.email}>"


class Patient(Base):
    __tablename__ = "patients"

    id = Column(UUID(as_uuid=False), primary_key=True, default=generate_uuid)
    anon_id = Column(String(64), unique=True, nullable=False, index=True)
    age_range = Column(String(20), nullable=True)
    sex = Column(String(10), nullable=True)
    ethnicity_group = Column(String(50), nullable=True)
    consanguinity = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    cases = relationship("Case", back_populates="patient")

    def __repr__(self):
        return f"<Patient {self.anon_id}>"


class Case(Base):
    __tablename__ = "cases"

    id = Column(UUID(as_uuid=False), primary_key=True, default=generate_uuid)
    patient_id = Column(UUID(as_uuid=False), ForeignKey("patients.id"), nullable=False)
    created_by = Column(UUID(as_uuid=False), ForeignKey("users.id"), nullable=False)
    symptoms = Column(JSONB, nullable=True)
    hpo_codes = Column(ARRAY(String), nullable=True)
    negated_symptoms = Column(JSONB, nullable=True)
    lab_results = Column(JSONB, nullable=True)
    timeline = Column(JSONB, nullable=True)
    family_history = Column(JSONB, nullable=True)
    raw_input_text = Column(Text, nullable=True)
    input_mode = Column(String(20), default="form")
    status = Column(String(20), default="pending")
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    patient = relationship("Patient", back_populates="cases")
    created_by_user = relationship("User", back_populates="cases")
    agent_outputs = relationship("AgentOutput", back_populates="case")
    diagnosis = relationship("Diagnosis", back_populates="case", uselist=False)

    def __repr__(self):
        return f"<Case {self.id}>"


class AgentOutput(Base):
    __tablename__ = "agent_outputs"

    id = Column(UUID(as_uuid=False), primary_key=True, default=generate_uuid)
    case_id = Column(UUID(as_uuid=False), ForeignKey("cases.id"), nullable=False)
    agent_name = Column(String(50), nullable=False)
    round_number = Column(Integer, nullable=False)
    top3_diseases = Column(JSONB, nullable=True)
    overall_confidence = Column(Float, nullable=True)
    specialist_notes = Column(JSONB, nullable=True)
    processing_time_seconds = Column(Float, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    case = relationship("Case", back_populates="agent_outputs")

    def __repr__(self):
        return f"<AgentOutput {self.agent_name}>"


class Diagnosis(Base):
    __tablename__ = "diagnoses"

    id = Column(UUID(as_uuid=False), primary_key=True, default=generate_uuid)
    case_id = Column(UUID(as_uuid=False), ForeignKey("cases.id"), unique=True, nullable=False)
    top5_final = Column(JSONB, nullable=True)
    confidence_scores = Column(JSONB, nullable=True)
    uncertainty_flagged = Column(Boolean, default=False)
    escalation_message = Column(Text, nullable=True)
    clinician_approved = Column(Boolean, default=False)
    clinician_id = Column(UUID(as_uuid=False), ForeignKey("users.id"), nullable=True)
    clinician_modifications = Column(JSONB, nullable=True)
    clinician_notes = Column(Text, nullable=True)
    final_diagnosis = Column(String(255), nullable=True)
    analysis_start = Column(DateTime, nullable=True)
    analysis_end = Column(DateTime, nullable=True)
    total_rounds = Column(Integer, default=1)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    case = relationship("Case", back_populates="diagnosis")

    def __repr__(self):
        return f"<Diagnosis {self.case_id}>"


class Feedback(Base):
    __tablename__ = "feedback"

    id = Column(UUID(as_uuid=False), primary_key=True, default=generate_uuid)

    # No foreign key constraints — accepts any case_id
    case_id = Column(UUID(as_uuid=False), nullable=False)
    diagnosis_id = Column(UUID(as_uuid=False), nullable=True)
    clinician_id = Column(UUID(as_uuid=False), nullable=True)

    system_top1 = Column(String(255), nullable=True)
    correct_diagnosis = Column(String(255), nullable=True)
    was_top1_correct = Column(Boolean, nullable=True)
    was_in_top5 = Column(Boolean, nullable=True)
    correct_rank = Column(Integer, nullable=True)
    clinician_notes = Column(Text, nullable=True)
    kb_gap_flagged = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    def __repr__(self):
        return f"<Feedback correct={self.was_top1_correct}>"


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(UUID(as_uuid=False), primary_key=True, default=generate_uuid)
    case_id = Column(UUID(as_uuid=False), nullable=True)
    actor_id = Column(UUID(as_uuid=False), nullable=True)
    action = Column(String(100), nullable=False)
    details = Column(JSONB, nullable=True)
    ip_address = Column(String(45), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    def __repr__(self):
        return f"<AuditLog {self.action}>"
