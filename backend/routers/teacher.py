from datetime import date, time
from typing import Optional

from sqlalchemy import and_, select
from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from typing import Literal

from models import (
    User,
    TeacherAssignment,
    Subject,
    Class,
    Enrollment,
    Assessment,
    AssessmentAnnouncement,
    GeneralAnnouncement,
    Mark,
)

from routers.auth import get_db, get_current_teacher

router = APIRouter()

class MarkEntryRequest(BaseModel):
    student_id: int
    assessment_id: int
    obtained_marks: float = Field(ge=0)
# ==========================================
# TEACHER ASSIGNED SUBJECTS AND CLASSES
# ==========================================

class AssessmentAnnouncementRequest(BaseModel):
    subject_id: int
    class_id: int

    name: str = Field(min_length=1, max_length=100)
    max_marks: float = Field(gt=0)

    assessment_date: date
    assessment_time: Optional[time] = None

    description: Optional[str] = None

# ==========================================
# GENERAL ANNOUNCEMENT REQUEST
# ==========================================

class GeneralAnnouncementRequest(BaseModel):
    subject_id: int
    class_id: int

    title: str = Field(min_length=1, max_length=150)

    announcement_type: Literal[
        "CANCELLATION",
        "RESCHEDULE",
        "ROOM_CHANGE",
        "EXTRA_CLASS",
        "DEADLINE_EXTENSION",
        "OTHER",
    ]

    message: str = Field(min_length=1)

    priority: Literal["NORMAL", "IMPORTANT"] = "NORMAL"

    event_date: Optional[date] = None
    new_date: Optional[date] = None
    new_time: Optional[time] = None


@router.get("/my-assignments")
def get_my_assignments(
    db: Session = Depends(get_db),
    current_teacher: User = Depends(get_current_teacher),
):
    statement = (
        select(
            TeacherAssignment.id.label("assignment_id"),
            Subject.id.label("subject_id"),
            Subject.name.label("subject_name"),
            Subject.subject_code,
            Class.id.label("class_id"),
            Class.name.label("class_name"),
        )
        .join(
            Subject,
            TeacherAssignment.subject_id == Subject.id,
        )
        .join(
            Class,
            TeacherAssignment.class_id == Class.id,
        )
        .where(
            TeacherAssignment.teacher_id == current_teacher.id
        )
        .order_by(Class.name, Subject.name)
    )

    rows = db.execute(statement).all()

    return [
        {
            "assignment_id": row.assignment_id,
            "subject_id": row.subject_id,
            "subject_name": row.subject_name,
            "subject_code": row.subject_code,
            "class_id": row.class_id,
            "class_name": row.class_name,
        }
        for row in rows
    ]


# ==========================================
# CREATE ASSESSMENT ANNOUNCEMENT
# ==========================================

@router.post("/announcements")
def create_assessment_announcement(
    request: AssessmentAnnouncementRequest,
    db: Session = Depends(get_db),
    current_teacher: User = Depends(get_current_teacher),
):
    # 1. Verify teacher assignment
    assignment = db.scalar(
        select(TeacherAssignment).where(
            TeacherAssignment.teacher_id == current_teacher.id,
            TeacherAssignment.subject_id == request.subject_id,
            TeacherAssignment.class_id == request.class_id,
        )
    )

    if assignment is None:
        raise HTTPException(
            status_code=403,
            detail="You are not assigned to this subject and class.",
        )

    # 2. Create an unpublished assessment
    assessment = Assessment(
        subject_id=request.subject_id,
        class_id=request.class_id,
        name=request.name.strip(),
        max_marks=request.max_marks,
        is_published=False,
    )

    try:
        db.add(assessment)

        # Generate assessment ID before creating announcement
        db.flush()

        # 3. Create the announcement linked to assessment
        announcement = AssessmentAnnouncement(
            teacher_id=current_teacher.id,
            subject_id=request.subject_id,
            class_id=request.class_id,
            assessment_id=assessment.id,
            assessment_date=request.assessment_date,
            assessment_time=request.assessment_time,
            description=request.description,
        )

        db.add(announcement)

        # Save both records together
        db.commit()

        db.refresh(assessment)
        db.refresh(announcement)

    except SQLAlchemyError:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Could not create assessment announcement.",
        )

    return {
        "message": "Assessment announcement created successfully.",
        "announcement_id": announcement.id,
        "assessment_id": assessment.id,
        "assessment_name": assessment.name,
        "subject_id": announcement.subject_id,
        "class_id": announcement.class_id,
        "assessment_date": announcement.assessment_date,
        "assessment_time": announcement.assessment_time,
        "description": announcement.description,
    }



@router.get("/students")
def get_assigned_students(
    subject_id: int,
    class_id: int,
    db: Session = Depends(get_db),
    current_teacher: User = Depends(get_current_teacher),
):
    # Check whether this teacher is assigned to this subject and class
    assignment = db.scalar(
        select(TeacherAssignment).where(
            TeacherAssignment.teacher_id == current_teacher.id,
            TeacherAssignment.subject_id == subject_id,
            TeacherAssignment.class_id == class_id,
        )
    )

    if assignment is None:
        from fastapi import HTTPException, status

        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not assigned to this subject and class.",
        )

    # Fetch students enrolled in the class
    statement = (
        select(User.id, User.name, User.email)
        .join(Enrollment, Enrollment.student_id == User.id)
        .where(
            Enrollment.class_id == class_id,
            User.role == "student",
            User.is_active == True,
        )
        .order_by(User.name)
    )

    students = db.execute(statement).all()

    return {
        "subject_id": subject_id,
        "class_id": class_id,
        "total_students": len(students),
        "students": [
            {
                "id": student.id,
                "name": student.name,
                "email": student.email,
            }
            for student in students
        ],
    }

@router.get("/assessments")
def get_assigned_assessments(
    subject_id: int,
    class_id: int,
    db: Session = Depends(get_db),
    current_teacher: User = Depends(get_current_teacher),
):
    # Verify teacher assignment
    assignment = db.scalar(
        select(TeacherAssignment).where(
            TeacherAssignment.teacher_id == current_teacher.id,
            TeacherAssignment.subject_id == subject_id,
            TeacherAssignment.class_id == class_id,
        )
    )

    if assignment is None:
        raise HTTPException(
            status_code=403,
            detail="You are not assigned to this subject and class.",
        )

    # Fetch assessments
    assessments = db.scalars(
        select(Assessment)
        .where(
            Assessment.subject_id == subject_id,
            Assessment.class_id == class_id,
        )
        .order_by(Assessment.id)
    ).all()

    return [
        {
            "assessment_id": assessment.id,
            "name": assessment.name,
            "max_marks": float(assessment.max_marks),
            "is_published": assessment.is_published,
        }
        for assessment in assessments
    ]

@router.get("/assessment-marks")
def get_assessment_marks(
    assessment_id: int,
    db: Session = Depends(get_db),
    current_teacher: User = Depends(get_current_teacher),
):
    # Find the assessment
    assessment = db.get(Assessment, assessment_id)

    if assessment is None:
        raise HTTPException(
            status_code=404,
            detail="Assessment not found.",
        )

    # Verify teacher assignment
    assignment = db.scalar(
        select(TeacherAssignment).where(
            TeacherAssignment.teacher_id == current_teacher.id,
            TeacherAssignment.subject_id == assessment.subject_id,
            TeacherAssignment.class_id == assessment.class_id,
        )
    )

    if assignment is None:
        raise HTTPException(
            status_code=403,
            detail="You are not assigned to this assessment.",
        )

    # Get all enrolled students and their marks
    statement = (
        select(
            User.id.label("student_id"),
            User.name,
            User.email,
            Mark.obtained_marks,
        )
        .join(Enrollment, Enrollment.student_id == User.id)
        .outerjoin(
            Mark,
            and_(
                Mark.student_id == User.id,
                Mark.assessment_id == assessment_id,
            ),
        )
        .where(
            Enrollment.class_id == assessment.class_id,
            User.role == "student",
        )
        .order_by(User.name)
    )

    rows = db.execute(statement).all()

    return {
        "assessment_id": assessment.id,
        "assessment_name": assessment.name,
        "max_marks": float(assessment.max_marks),
        "is_published": assessment.is_published,
        "total_students": len(rows),
        "students": [
            {
                "student_id": row.student_id,
                "name": row.name,
                "email": row.email,
                "obtained_marks": (
                    float(row.obtained_marks)
                    if row.obtained_marks is not None
                    else None
                ),
            }
            for row in rows
        ],
    }
@router.post("/marks")
def enter_or_update_marks(
    request: MarkEntryRequest,
    db: Session = Depends(get_db),
    current_teacher: User = Depends(get_current_teacher),
):
    # Find assessment
    assessment = db.get(Assessment, request.assessment_id)

    if assessment is None:
        raise HTTPException(
            status_code=404,
            detail="Assessment not found.",
        )

    # Verify teacher assignment
    assignment = db.scalar(
        select(TeacherAssignment).where(
            TeacherAssignment.teacher_id == current_teacher.id,
            TeacherAssignment.subject_id == assessment.subject_id,
            TeacherAssignment.class_id == assessment.class_id,
        )
    )

    if assignment is None:
        raise HTTPException(
            status_code=403,
            detail="You are not assigned to this assessment.",
        )

    # Validate maximum marks
    if request.obtained_marks > float(assessment.max_marks):
        raise HTTPException(
            status_code=400,
            detail="Obtained marks cannot exceed maximum marks.",
        )

    # Verify student enrollment
    enrollment = db.scalar(
        select(Enrollment).where(
            Enrollment.student_id == request.student_id,
            Enrollment.class_id == assessment.class_id,
        )
    )

    if enrollment is None:
        raise HTTPException(
            status_code=404,
            detail="Student is not enrolled in this class.",
        )

    # Check whether marks already exist
    mark = db.scalar(
        select(Mark).where(
            Mark.student_id == request.student_id,
            Mark.assessment_id == request.assessment_id,
        )
    )

    if mark:
        mark.obtained_marks = request.obtained_marks
        message = "Marks updated successfully."
    else:
        mark = Mark(
            student_id=request.student_id,
            assessment_id=request.assessment_id,
            obtained_marks=request.obtained_marks,
        )
        db.add(mark)
        message = "Marks entered successfully."

    try:
        db.commit()
        db.refresh(mark)
    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Could not save marks.",
        )

    return {
        "message": message,
        "student_id": mark.student_id,
        "assessment_id": mark.assessment_id,
        "obtained_marks": float(mark.obtained_marks),
    }

@router.post("/assessments/{assessment_id}/publish")
def publish_assessment_marks(
    assessment_id: int,
    db: Session = Depends(get_db),
    current_teacher: User = Depends(get_current_teacher),
):
    # 1. Find assessment
    assessment = db.get(Assessment, assessment_id)

    if assessment is None:
        raise HTTPException(
            status_code=404,
            detail="Assessment not found.",
        )

    # 2. Verify teacher assignment
    assignment = db.scalar(
        select(TeacherAssignment).where(
            TeacherAssignment.teacher_id == current_teacher.id,
            TeacherAssignment.subject_id == assessment.subject_id,
            TeacherAssignment.class_id == assessment.class_id,
        )
    )

    if assignment is None:
        raise HTTPException(
            status_code=403,
            detail="You are not assigned to this assessment.",
        )

    # 3. Prevent publishing twice
    if assessment.is_published:
        raise HTTPException(
            status_code=400,
            detail="Assessment marks are already published.",
        )

    # 4. Check whether any enrolled student is missing marks
    missing_student = db.scalar(
        select(User.id)
        .join(
            Enrollment,
            Enrollment.student_id == User.id,
        )
        .outerjoin(
            Mark,
            and_(
                Mark.student_id == User.id,
                Mark.assessment_id == assessment_id,
            ),
        )
        .where(
            Enrollment.class_id == assessment.class_id,
            User.role == "student",
            Mark.student_id.is_(None),
        )
        .limit(1)
    )

    if missing_student is not None:
        raise HTTPException(
            status_code=400,
            detail=(
                "Cannot publish. Enter marks for all "
                "enrolled students first."
            ),
        )

    # 5. Publish marks
    assessment.is_published = True

    try:
        db.commit()
        db.refresh(assessment)

    except SQLAlchemyError:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Could not publish assessment marks.",
        )

    # 6. Return success response
    return {
        "message": "Assessment marks published successfully.",
        "assessment_id": assessment.id,
        "assessment_name": assessment.name,
        "is_published": assessment.is_published,
    }

# ==========================================
# CREATE GENERAL CLASS ANNOUNCEMENT
# ==========================================

@router.post("/general-announcements")
def create_general_announcement(
    request: GeneralAnnouncementRequest,
    db: Session = Depends(get_db),
    current_teacher: User = Depends(get_current_teacher),
):
    # 1. Verify teacher assignment
    assignment = db.scalar(
        select(TeacherAssignment).where(
            TeacherAssignment.teacher_id == current_teacher.id,
            TeacherAssignment.subject_id == request.subject_id,
            TeacherAssignment.class_id == request.class_id,
        )
    )

    if assignment is None:
        raise HTTPException(
            status_code=403,
            detail="You are not assigned to this subject and class.",
        )

    # 2. Validate rescheduling details
    if request.announcement_type == "RESCHEDULE":
        if request.new_date is None and request.new_time is None:
            raise HTTPException(
                status_code=400,
                detail="Provide a new date or new time for rescheduling.",
            )

    # 3. Create announcement
    announcement = GeneralAnnouncement(
        teacher_id=current_teacher.id,
        subject_id=request.subject_id,
        class_id=request.class_id,
        title=request.title.strip(),
        announcement_type=request.announcement_type,
        message=request.message.strip(),
        priority=request.priority,
        event_date=request.event_date,
        new_date=request.new_date,
        new_time=request.new_time,
    )

    try:
        db.add(announcement)
        db.commit()
        db.refresh(announcement)

    except SQLAlchemyError:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Could not create general announcement.",
        )

    # 4. Return success
    return {
        "message": "General announcement created successfully.",
        "announcement_id": announcement.id,
        "title": announcement.title,
        "announcement_type": announcement.announcement_type,
        "subject_id": announcement.subject_id,
        "class_id": announcement.class_id,
        "message": announcement.message,
        "priority": announcement.priority,
        "event_date": announcement.event_date,
        "new_date": announcement.new_date,
        "new_time": announcement.new_time,
        "created_at": announcement.created_at,
    }