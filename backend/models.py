from sqlalchemy import (
    Boolean,
    Column,
    ForeignKey,
    Integer,
    String,
    UniqueConstraint,
    Numeric,
    Date,
    Time,
    DateTime,
    Text,
)
from datetime import datetime
from sqlalchemy.orm import declarative_base, relationship

Base = declarative_base()


# ==========================================
# USERS
# ==========================================

class User(Base):
    __tablename__ = "Users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(255), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(20), nullable=False)

    is_active = Column(Boolean, default=True, nullable=False)

    branch_id = Column(
        Integer,
        ForeignKey("Branches.id"),
        nullable=True
    )

    approval_status = Column(
        String(20),
        default="APPROVED",
        nullable=False
    )


# ==========================================
# DEPARTMENTS
# ==========================================

class Department(Base):
    __tablename__ = "Departments"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, nullable=False)


# ==========================================
# BRANCHES
# ==========================================

class Branch(Base):
    __tablename__ = "Branches"

    id = Column(Integer, primary_key=True, index=True)

    department_id = Column(
        Integer,
        ForeignKey("Departments.id"),
        nullable=False
    )

    name = Column(String(100), nullable=False)
    branch_code = Column(String(20), nullable=False)

    __table_args__ = (
        UniqueConstraint(
            "department_id",
            "name",
            name="uq_department_branch"
        ),
        UniqueConstraint(
            "branch_code",
            name="uq_branch_code"
        ),
    )


# ==========================================
# CLASSES
# ==========================================

class Class(Base):
    __tablename__ = "Classes"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    enrollment_code = Column(String(50), unique=True, nullable=False)


# ==========================================
# SUBJECTS
# ==========================================

class Subject(Base):
    __tablename__ = "Subjects"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    subject_code = Column(String(30), unique=True, nullable=False)


# ==========================================
# TEACHER ASSIGNMENTS
# ==========================================

class TeacherAssignment(Base):
    __tablename__ = "TeacherAssignments"

    __table_args__ = (
        UniqueConstraint(
            "teacher_id",
            "subject_id",
            "class_id",
            name="uq_teacher_subject_class"
        ),
    )

    id = Column(Integer, primary_key=True, index=True)

    teacher_id = Column(
        Integer,
        ForeignKey("Users.id"),
        nullable=False
    )

    subject_id = Column(
        Integer,
        ForeignKey("Subjects.id"),
        nullable=False
    )

    class_id = Column(
        Integer,
        ForeignKey("Classes.id"),
        nullable=False
    )


# ==========================================
# ENROLLMENTS
# ==========================================

class Enrollment(Base):
    __tablename__ = "Enrollments"

    __table_args__ = (
        UniqueConstraint(
            "student_id",
            "class_id",
            name="uq_student_class"
        ),
    )

    id = Column(Integer, primary_key=True, index=True)

    student_id = Column(
        Integer,
        ForeignKey("Users.id"),
        nullable=False
    )

    class_id = Column(
        Integer,
        ForeignKey("Classes.id"),
        nullable=False
    )


# ==========================================
# ASSESSMENTS
# ==========================================

class Assessment(Base):
    __tablename__ = "Assessments"

    id = Column(Integer, primary_key=True, index=True)

    subject_id = Column(
        Integer,
        ForeignKey("Subjects.id"),
        nullable=False
    )

    class_id = Column(
        Integer,
        ForeignKey("Classes.id"),
        nullable=False
    )

    name = Column(String(100), nullable=False)

    max_marks = Column(Numeric(7, 2), nullable=False)

    is_published = Column(
        Boolean,
        default=False,
        nullable=False
    )


# ==========================================
# MARKS
# ==========================================

class Mark(Base):
    __tablename__ = "Marks"

    id = Column(Integer, primary_key=True, index=True)

    student_id = Column(
        Integer,
        ForeignKey("Users.id"),
        nullable=False
    )

    assessment_id = Column(
        Integer,
        ForeignKey("Assessments.id"),
        nullable=False
    )

    obtained_marks = Column(Numeric(7, 2), nullable=False)

    __table_args__ = (
        UniqueConstraint(
            "student_id",
            "assessment_id",
            name="uq_student_assessment_mark"
        ),
    )


# ==========================================
# CURRICULUM CONFIGURATION
# ==========================================

class CurriculumConfig(Base):
    __tablename__ = "CurriculumConfig"

    id = Column(Integer, primary_key=True, index=True)

    branch_id = Column(
        Integer,
        ForeignKey("Branches.id"),
        nullable=False
    )

    semester = Column(Integer, nullable=False)

    required_common_electives = Column(
        Integer,
        default=1,
        nullable=False
    )

    required_branch_electives = Column(
        Integer,
        default=1,
        nullable=False
    )

    __table_args__ = (
        UniqueConstraint(
            "branch_id",
            "semester",
            name="uq_branch_semester_config"
        ),
    )


# ==========================================
# CURRICULUM SUBJECTS
# ==========================================

class CurriculumSubject(Base):
    __tablename__ = "CurriculumSubjects"

    id = Column(Integer, primary_key=True, index=True)

    branch_id = Column(
        Integer,
        ForeignKey("Branches.id"),
        nullable=False
    )

    semester = Column(Integer, nullable=False)

    subject_id = Column(
        Integer,
        ForeignKey("Subjects.id"),
        nullable=False
    )

    subject_type = Column(
        String(20),
        nullable=False
    )  # COMPULSORY or ELECTIVE

    elective_group = Column(
        String(20),
        nullable=True
    )  # COMMON or BRANCH

    __table_args__ = (
        UniqueConstraint(
            "branch_id",
            "semester",
            "subject_id",
            name="uq_branch_semester_subject"
        ),
    )


# ==========================================
# STUDENT ELECTIVE SELECTIONS
# ==========================================

class StudentElectiveSelection(Base):
    __tablename__ = "StudentElectiveSelections"

    id = Column(Integer, primary_key=True, index=True)

    student_id = Column(
        Integer,
        ForeignKey("Users.id"),
        nullable=False
    )

    semester = Column(Integer, nullable=False)

    subject_id = Column(
        Integer,
        ForeignKey("Subjects.id"),
        nullable=False
    )

    elective_group = Column(
        String(20),
        nullable=False
    )  # COMMON or BRANCH

    approval_status = Column(
        String(20),
        default="PENDING",
        nullable=False
    )  # PENDING, APPROVED, REJECTED

    __table_args__ = (
        UniqueConstraint(
            "student_id",
            "semester",
            "elective_group",
            name="uq_student_semester_elective_group"
        ),
    )

# ==========================================
# ASSESSMENT ANNOUNCEMENTS
# ==========================================

class AssessmentAnnouncement(Base):
    __tablename__ = "AssessmentAnnouncements"

    id = Column(Integer, primary_key=True, index=True)

    teacher_id = Column(
        Integer,
        ForeignKey("Users.id"),
        nullable=False
    )

    subject_id = Column(
        Integer,
        ForeignKey("Subjects.id"),
        nullable=False
    )

    class_id = Column(
        Integer,
        ForeignKey("Classes.id"),
        nullable=False
    )

    assessment_id = Column(
        Integer,
        ForeignKey("Assessments.id"),
        unique=True,
        nullable=False
    )

    assessment_date = Column(Date, nullable=False)

    assessment_time = Column(Time, nullable=True)

    description = Column(Text, nullable=True)

    created_at = Column(
        DateTime,
        default=datetime.utcnow,
        nullable=False
    )

# ==========================================
# GENERAL CLASS ANNOUNCEMENTS
# ==========================================

class GeneralAnnouncement(Base):
    __tablename__ = "GeneralAnnouncements"

    id = Column(Integer, primary_key=True, index=True)

    teacher_id = Column(
        Integer,
        ForeignKey("Users.id"),
        nullable=False
    )

    subject_id = Column(
        Integer,
        ForeignKey("Subjects.id"),
        nullable=False
    )

    class_id = Column(
        Integer,
        ForeignKey("Classes.id"),
        nullable=False
    )

    title = Column(
        String(150),
        nullable=False
    )

    announcement_type = Column(
        String(30),
        nullable=False
    )  # CANCELLATION, RESCHEDULE, ROOM_CHANGE,
       # EXTRA_CLASS, DEADLINE_EXTENSION, OTHER

    message = Column(
        Text,
        nullable=False
    )

    priority = Column(
        String(20),
        default="NORMAL",
        nullable=False
    )  # NORMAL or IMPORTANT

    event_date = Column(
        Date,
        nullable=True
    )  # Original class/event date

    new_date = Column(
        Date,
        nullable=True
    )  # Updated date if rescheduled

    new_time = Column(
        Time,
        nullable=True
    )  # Updated time if rescheduled

    created_at = Column(
        DateTime,
        default=datetime.utcnow,
        nullable=False
    )