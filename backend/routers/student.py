
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select, and_
from sqlalchemy.orm import Session

from models import (
    User,
    Subject,
    Class,
    Assessment,
    AssessmentAnnouncement,
    GeneralAnnouncement,
    Enrollment,
    Mark,
    CurriculumSubject,
    StudentElectiveSelection,
)
from routers.auth import get_db, get_current_user
from pydantic import BaseModel


router = APIRouter()


class ElectiveSelectionRequest(BaseModel):
    common_subject_id: int
    branch_subject_id: int


@router.get("/me")
def get_my_profile(
    current_user: User = Depends(get_current_user),
):
    return current_user


# ==========================================
# STUDENT ASSESSMENT ANNOUNCEMENTS
# ==========================================

@router.get("/announcements")
def get_my_announcements(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role != "student":
        raise HTTPException(
            status_code=403,
            detail="Student access required.",
        )

    statement = (
        select(
            AssessmentAnnouncement.id.label("announcement_id"),
            AssessmentAnnouncement.assessment_id,
            AssessmentAnnouncement.assessment_date,
            AssessmentAnnouncement.assessment_time,
            AssessmentAnnouncement.description,
            AssessmentAnnouncement.created_at,
            Subject.name.label("subject_name"),
            Subject.subject_code,
            Assessment.name.label("assessment_name"),
            Assessment.max_marks,
            Class.name.label("class_name"),
            User.name.label("teacher_name"),
        )
        .join(
            Assessment,
            AssessmentAnnouncement.assessment_id == Assessment.id,
        )
        .join(
            Subject,
            AssessmentAnnouncement.subject_id == Subject.id,
        )
        .join(
            Class,
            AssessmentAnnouncement.class_id == Class.id,
        )
        .join(
            Enrollment,
            Enrollment.class_id == AssessmentAnnouncement.class_id,
        )
        .join(
            User,
            AssessmentAnnouncement.teacher_id == User.id,
        )
        .where(
            Enrollment.student_id == current_user.id,
        )
        .order_by(
            AssessmentAnnouncement.assessment_date.asc(),
            AssessmentAnnouncement.assessment_time.asc(),
        )
    )

    rows = db.execute(statement).all()

    return [
        {
            "announcement_id": row.announcement_id,
            "assessment_id": row.assessment_id,
            "subject_name": row.subject_name,
            "subject_code": row.subject_code,
            "class_name": row.class_name,
            "assessment_name": row.assessment_name,
            "max_marks": float(row.max_marks),
            "assessment_date": row.assessment_date,
            "assessment_time": row.assessment_time,
            "description": row.description,
            "teacher_name": row.teacher_name,
            "created_at": row.created_at,
        }
        for row in rows
    ]


@router.get("/my-marks")
def get_my_marks(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    statement = (
        select(
            Subject.id.label("subject_id"),
            Subject.name.label("subject_name"),
            Subject.subject_code,
            Assessment.id.label("assessment_id"),
            Assessment.name.label("assessment_name"),
            Assessment.max_marks,
            Mark.obtained_marks,
        )
        .join(Assessment, Assessment.subject_id == Subject.id)
        .join(Enrollment, Enrollment.class_id == Assessment.class_id)
        .outerjoin(
            Mark,
            and_(
                Mark.assessment_id == Assessment.id,
                Mark.student_id == current_user.id,
            ),
        )
        .where(
            Enrollment.student_id == current_user.id,
            Assessment.is_published == True,
        )
        .order_by(Subject.name, Assessment.id)
    )

    rows = db.execute(statement).all()
    subjects_by_id = {}

    for row in rows:
        subject_id = row.subject_id

        if subject_id not in subjects_by_id:
            subjects_by_id[subject_id] = {
                "subject_id": subject_id,
                "subject_name": row.subject_name,
                "subject_code": row.subject_code,
                "assessments": [],
                "obtained_total": 0,
                "completed_max_total": 0,
            }

        score = (
            float(row.obtained_marks)
            if row.obtained_marks is not None
            else None
        )
        maximum = float(row.max_marks)

        subjects_by_id[subject_id]["assessments"].append({
            "assessment_id": row.assessment_id,
            "name": row.assessment_name,
            "obtained_marks": score,
            "max_marks": maximum,
            "pending": score is None,
        })

        if score is not None:
            subjects_by_id[subject_id]["obtained_total"] += score
            subjects_by_id[subject_id]["completed_max_total"] += maximum

    return list(subjects_by_id.values())


@router.get("/my-electives")
def get_my_electives(
    semester: int = 1,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role != "student":
        raise HTTPException(status_code=403, detail="Student access required.")

    if not current_user.branch_id:
        raise HTTPException(status_code=400, detail="Student branch is not assigned.")

    if semester < 1:
        raise HTTPException(status_code=400, detail="Invalid semester.")

    curriculum_rows = db.execute(
        select(CurriculumSubject, Subject)
        .join(Subject, CurriculumSubject.subject_id == Subject.id)
        .where(
            CurriculumSubject.branch_id == current_user.branch_id,
            CurriculumSubject.semester == semester,
            CurriculumSubject.subject_type == "ELECTIVE",
        )
    ).all()

    common_electives = []
    branch_electives = []

    for curriculum, subject in curriculum_rows:
        elective = {
            "subject_id": subject.id,
            "subject_name": subject.name,
            "subject_code": subject.subject_code,
        }

        if curriculum.elective_group == "COMMON":
            common_electives.append(elective)
        elif curriculum.elective_group == "BRANCH":
            branch_electives.append(elective)

    selection_rows = db.execute(
        select(StudentElectiveSelection, Subject)
        .join(Subject, StudentElectiveSelection.subject_id == Subject.id)
        .where(
            StudentElectiveSelection.student_id == current_user.id,
            StudentElectiveSelection.semester == semester,
        )
    ).all()

    selections = {"common": None, "branch": None}

    for selection, subject in selection_rows:
        selections[selection.elective_group.lower()] = {
            "subject_id": subject.id,
            "subject_name": subject.name,
            "subject_code": subject.subject_code,
            "approval_status": selection.approval_status,
        }

    return {
        "semester": semester,
        "branch_id": current_user.branch_id,
        "common_electives": common_electives,
        "branch_electives": branch_electives,
        "selections": selections,
    }


@router.post("/my-electives")
def submit_my_electives(
    request: ElectiveSelectionRequest,
    semester: int = 1,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role != "student":
        raise HTTPException(status_code=403, detail="Student access required.")

    if not current_user.branch_id:
        raise HTTPException(status_code=400, detail="Student branch is not assigned.")

    if semester < 1:
        raise HTTPException(status_code=400, detail="Invalid semester.")

    common_elective = db.scalar(
        select(CurriculumSubject).where(
            CurriculumSubject.branch_id == current_user.branch_id,
            CurriculumSubject.semester == semester,
            CurriculumSubject.subject_id == request.common_subject_id,
            CurriculumSubject.subject_type == "ELECTIVE",
            CurriculumSubject.elective_group == "COMMON",
        )
    )

    if common_elective is None:
        raise HTTPException(status_code=400, detail="Invalid common elective selection.")

    branch_elective = db.scalar(
        select(CurriculumSubject).where(
            CurriculumSubject.branch_id == current_user.branch_id,
            CurriculumSubject.semester == semester,
            CurriculumSubject.subject_id == request.branch_subject_id,
            CurriculumSubject.subject_type == "ELECTIVE",
            CurriculumSubject.elective_group == "BRANCH",
        )
    )

    if branch_elective is None:
        raise HTTPException(status_code=400, detail="Invalid branch elective selection.")

    if request.common_subject_id == request.branch_subject_id:
        raise HTTPException(status_code=400, detail="Select two different electives.")

    try:
        existing = db.scalars(
            select(StudentElectiveSelection)
            .where(
                StudentElectiveSelection.student_id == current_user.id,
                StudentElectiveSelection.semester == semester,
            )
            .with_for_update()
        ).all()

        existing_by_group = {
            selection.elective_group: selection for selection in existing
        }

        choices = [
            ("COMMON", request.common_subject_id),
            ("BRANCH", request.branch_subject_id),
        ]

        for group, subject_id in choices:
            selection = existing_by_group.get(group)

            if selection:
                if selection.approval_status == "APPROVED":
                    if selection.subject_id != subject_id:
                        raise HTTPException(
                            status_code=400,
                            detail=f"Your approved {group.lower()} elective cannot be changed.",
                        )
                elif selection.approval_status == "PENDING":
                    if selection.subject_id != subject_id:
                        raise HTTPException(
                            status_code=400,
                            detail=f"Your {group.lower()} elective is still pending approval.",
                        )
                elif selection.approval_status == "REJECTED":
                    selection.subject_id = subject_id
                    selection.approval_status = "PENDING"
            else:
                db.add(
                    StudentElectiveSelection(
                        student_id=current_user.id,
                        semester=semester,
                        subject_id=subject_id,
                        elective_group=group,
                        approval_status="PENDING",
                    )
                )

        db.commit()

    except HTTPException:
        db.rollback()
        raise
    except Exception:
        db.rollback()
        raise HTTPException(status_code=500, detail="Could not submit elective selections.")

    return {
        "message": "Elective selections processed successfully.",
        "semester": semester,
        "selections": {
            "common_subject_id": request.common_subject_id,
            "branch_subject_id": request.branch_subject_id,
        },
    }

# ==========================================
# STUDENT GENERAL CLASS ANNOUNCEMENTS
# ==========================================

@router.get("/general-announcements")
def get_my_general_announcements(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # 1. Only students can access this endpoint
    if current_user.role != "student":
        raise HTTPException(
            status_code=403,
            detail="Student access required.",
        )

    # 2. Fetch announcements for the student's enrolled classes
    statement = (
        select(
            GeneralAnnouncement.id.label("announcement_id"),
            GeneralAnnouncement.title,
            GeneralAnnouncement.announcement_type,
            GeneralAnnouncement.message,
            GeneralAnnouncement.priority,
            GeneralAnnouncement.event_date,
            GeneralAnnouncement.new_date,
            GeneralAnnouncement.new_time,
            GeneralAnnouncement.created_at,
            Subject.name.label("subject_name"),
            Subject.subject_code,
            Class.name.label("class_name"),
            User.name.label("teacher_name"),
        )
        .join(
            Subject,
            GeneralAnnouncement.subject_id == Subject.id,
        )
        .join(
            Class,
            GeneralAnnouncement.class_id == Class.id,
        )
        .join(
            Enrollment,
            Enrollment.class_id == GeneralAnnouncement.class_id,
        )
        .join(
            User,
            GeneralAnnouncement.teacher_id == User.id,
        )
        .where(
            Enrollment.student_id == current_user.id,
        )
        .order_by(
            GeneralAnnouncement.created_at.desc(),
        )
    )

    rows = db.execute(statement).all()

    # 3. Return announcements
    return [
        {
            "announcement_id": row.announcement_id,
            "title": row.title,
            "announcement_type": row.announcement_type,
            "message": row.message,
            "priority": row.priority,
            "subject_name": row.subject_name,
            "subject_code": row.subject_code,
            "class_name": row.class_name,
            "teacher_name": row.teacher_name,
            "event_date": row.event_date,
            "new_date": row.new_date,
            "new_time": row.new_time,
            "created_at": row.created_at,
        }
        for row in rows
    ]