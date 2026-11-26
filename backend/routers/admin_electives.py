
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from models import (
    User,
    Subject,
    Branch,
    StudentElectiveSelection,
)
from routers.auth import get_db, get_current_admin

router = APIRouter()


@router.get("/elective-selections")
def get_pending_elective_selections(
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
):
    rows = db.execute(
        select(
            StudentElectiveSelection,
            Subject,
            User,
            Branch,
        )
        .join(
            User,
            StudentElectiveSelection.student_id == User.id,
        )
        .join(
            Subject,
            StudentElectiveSelection.subject_id == Subject.id,
        )
        .outerjoin(
            Branch,
            User.branch_id == Branch.id,
        )
        .where(
            User.role == "student",
            StudentElectiveSelection.approval_status == "PENDING",
        )
        .order_by(
            StudentElectiveSelection.student_id,
            StudentElectiveSelection.semester,
        )
    ).all()

    grouped = {}

    for selection, subject, student, branch in rows:
        key = (student.id, selection.semester)

        if key not in grouped:
            grouped[key] = {
                "student_id": student.id,
                "student_name": student.name,
                "student_email": student.email,
                "branch_name": branch.name if branch else None,
                "branch_code": branch.branch_code if branch else None,
                "semester": selection.semester,
                "approval_status": "PENDING",
                "common_elective": None,
                "branch_elective": None,
            }

        elective = {
            "selection_id": selection.id,
            "subject_id": subject.id,
            "subject_name": subject.name,
            "subject_code": subject.subject_code,
        }

        if selection.elective_group == "COMMON":
            grouped[key]["common_elective"] = elective
        elif selection.elective_group == "BRANCH":
            grouped[key]["branch_elective"] = elective

    return list(grouped.values())


def update_single_elective_status(
    selection_id: int,
    status: str,
    db: Session,
):
    selection = db.get(StudentElectiveSelection, selection_id)

    if selection is None:
        raise HTTPException(
            status_code=404,
            detail="Elective selection not found.",
        )

    if selection.approval_status != "PENDING":
        raise HTTPException(
            status_code=400,
            detail="This elective selection has already been processed.",
        )

    try:
        selection.approval_status = status
        db.commit()

    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Could not update elective selection.",
        )

    return {
        "message": f"Elective {status.lower()} successfully.",
        "selection_id": selection_id,
        "student_id": selection.student_id,
        "semester": selection.semester,
        "subject_id": selection.subject_id,
        "approval_status": status,
    }


@router.patch("/elective-selections/{selection_id}/approve")
def approve_single_elective(
    selection_id: int,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
):
    return update_single_elective_status(
        selection_id, "APPROVED", db
    )


@router.patch("/elective-selections/{selection_id}/reject")
def reject_single_elective(
    selection_id: int,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
):
    return update_single_elective_status(
        selection_id, "REJECTED", db
    )
