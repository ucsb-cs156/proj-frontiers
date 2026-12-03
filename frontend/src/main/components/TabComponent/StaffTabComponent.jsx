import { toast } from "react-toastify";
import { useBackend, useBackendMutation } from "main/utils/useBackend";
import React, { useState } from "react";
import {
  Alert,
  Button,
  Col,
  Form,
  ModalBody,
  ModalHeader,
  Row,
  OverlayTrigger,
  Tooltip,
} from "react-bootstrap";
import { BsInfoCircle } from "react-icons/bs";
import CourseStaffForm from "main/components/CourseStaff/CourseStaffForm";
import CourseStaffCSVUploadForm from "main/components/CourseStaff/CourseStaffCSVUploadForm";
import CourseStaffCSVUploadResult from "main/components/CourseStaff/CourseStaffCSVUploadResult";
import CourseStaffTable from "main/components/CourseStaff/CourseStaffTable";
import Modal from "react-bootstrap/Modal";
import CourseEmailsCard from "main/components/Emails/CourseEmailsCard";
import { courseEmailsQueryKey } from "main/utils/courseEmailsUtils";

export default function StaffTabComponent({
  courseId,
  testIdPrefix,
  currentUser,
  isInstructor = true,
  instructorEmail,
}) {
  const [postModal, showPostModal] = useState(false);
  const [postError, setPostError] = useState("");
  const [csvModal, setCsvModal] = useState(false);
  const [csvResult, setCsvResult] = useState(null);
  const [csvError, setCsvError] = useState(null);
  const { data: courseStaff } = useBackend(
    [`/api/coursestaff/course?courseId=${courseId}`],
    // Stryker disable next-line StringLiteral : GET and empty string are equivalent
    { method: "GET", url: `/api/coursestaff/course?courseId=${courseId}` },
    [],
    true,
  );
  const [searchTerm, setSearchTerm] = useState("");

  const objectToAxiosParamsPost = (staff) => ({
    url: `/api/coursestaff/post`,
    method: "POST",
    params: {
      courseId: courseId,
      firstName: staff.firstName,
      lastName: staff.lastName,
      email: staff.email,
    },
  });

  const objectToAxiosParamsCSV = (formData) => {
    const file = new FormData();
    file.append("file", formData.upload[0]);
    return {
      url: `/api/coursestaff/upload/csv`,
      data: file,
      params: {
        courseId: courseId,
      },
      method: "POST",
    };
  };

  const onSuccessStaff = (modalFn) => {
    toast("Staff roster successfully updated.");
    // Clear the search filter to show the updated roster
    setSearchTerm("");
    modalFn(false);
  };

  const staffPostMutation = useBackendMutation(
    objectToAxiosParamsPost,
    {
      onSuccess: () => onSuccessStaff(showPostModal),
      onError: (error) => {
        const message = error.response?.data?.message;
        setPostError(
          error.response?.status === 409 && typeof message === "string"
            ? message
            : "Could not add staff member. Please try again.",
        );
      },
    },
    [
      `/api/coursestaff/course?courseId=${courseId}`,
      courseEmailsQueryKey(courseId),
    ],
  );

  const staffCsvMutation = useBackendMutation(
    objectToAxiosParamsCSV,
    {
      onSuccess: (result) => {
        setCsvResult(result);
        setSearchTerm("");
        setCsvModal(false);
      },
      onError: (error) => {
        setCsvError(
          error.response?.data?.message ??
            "Upload could not be completed. Check the staff roster before retrying; some rows may have been saved.",
        );
      },
    },
    [
      `/api/coursestaff/course?courseId=${courseId}`,
      courseEmailsQueryKey(courseId),
    ],
  );

  const handlePostSubmit = (staff) => {
    setPostError("");
    staffPostMutation.mutate(staff);
  };

  // Reset the error when the dialog closes (rather than when it opens) so that
  // the initial state value is what the user sees the first time it opens.
  const closePostModal = () => {
    setPostError("");
    showPostModal(false);
  };

  const handleCsvSubmit = (formData) => {
    setCsvError(null);
    setCsvResult(null);
    staffCsvMutation.mutate(formData);
  };

  const openCsvHelp = () => {
    window.open("/help/csv#staff-information", "_blank");
  };

  const downloadCsv = () => {
    window.open(`/api/csv/coursestaff?courseId=${courseId}`, "_blank");
  };

  return (
    <div data-testid={`${testIdPrefix}-StaffTabComponent`}>
      <Modal
        show={postModal}
        onHide={closePostModal}
        centered={true}
        data-testid={`${testIdPrefix}-post-modal`}
      >
        <ModalHeader closeButton>Add Staff Member</ModalHeader>
        <ModalBody>
          <CourseStaffForm
            submitAction={handlePostSubmit}
            cancelDisabled={true}
            errorMessage={postError}
            isSubmitting={staffPostMutation.isPending}
          />
        </ModalBody>
      </Modal>
      <Modal
        show={csvModal}
        onHide={() => setCsvModal(false)}
        centered={true}
        data-testid={`${testIdPrefix}-csv-modal`}
      >
        <ModalHeader closeButton>Upload Staff CSV</ModalHeader>
        <ModalBody>
          {csvError && <Alert variant="danger">{csvError}</Alert>}
          <CourseStaffCSVUploadForm
            submitAction={handleCsvSubmit}
            isPending={staffCsvMutation.isPending}
          />
        </ModalBody>
      </Modal>
      {isInstructor && (
        <Row sm={3} className="p-2">
          <Col>
            <div className="d-flex align-items-center position-relative">
              <Button
                onClick={() => {
                  setCsvError(null);
                  setCsvModal(true);
                }}
                data-testid={`${testIdPrefix}-csv-button`}
                className="w-100 pe-5"
              >
                Upload Staff CSV
              </Button>
              <OverlayTrigger
                placement="right"
                overlay={
                  <Tooltip id="csv-help-tooltip">
                    Staff CSV Upload Format Help
                  </Tooltip>
                }
              >
                <BsInfoCircle
                  onClick={openCsvHelp}
                  style={{
                    position: "absolute",
                    top: "50%",
                    right: "0.75rem",
                    transform: "translateY(-50%)",
                    color: "#fff",
                    cursor: "pointer",
                    fontSize: "0.9rem",
                    userSelect: "none",
                  }}
                  data-testid={`${testIdPrefix}-csv-info-icon`}
                />
              </OverlayTrigger>
            </div>
          </Col>
          <Col>
            <Button
              onClick={() => showPostModal(true)}
              data-testid={`${testIdPrefix}-post-button`}
              className="w-100"
            >
              Add Staff Member
            </Button>
          </Col>
          <Col>
            <div className="d-flex align-items-center position-relative">
              <Button
                onClick={downloadCsv}
                data-testid={`${testIdPrefix}-download-csv-button`}
                className="w-100 pe-5"
              >
                Download Staff CSV
              </Button>
              <OverlayTrigger
                placement="right"
                overlay={
                  <Tooltip id="download-csv-help-tooltip">
                    Staff CSV Download Format Help
                  </Tooltip>
                }
              >
                <BsInfoCircle
                  onClick={openCsvHelp}
                  style={{
                    position: "absolute",
                    top: "50%",
                    right: "0.75rem",
                    transform: "translateY(-50%)",
                    color: "#fff",
                    cursor: "pointer",
                    fontSize: "0.9rem",
                    userSelect: "none",
                  }}
                  data-testid={`${testIdPrefix}-download-csv-info-icon`}
                />
              </OverlayTrigger>
            </div>
          </Col>
        </Row>
      )}
      {csvResult && <CourseStaffCSVUploadResult result={csvResult} />}
      <Row className="mb-1">
        <Form>
          <Form.Group as={Row} controlId="searchFilter">
            <Form.Label column sm={2}>
              Search Staff:
            </Form.Label>
            <Col sm={10}>
              <Form.Control
                type="text"
                placeholder="Search by name, email, or Github Login"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                data-testid={`${testIdPrefix}-search`}
              />
            </Col>
          </Form.Group>
        </Form>
      </Row>
      <Row>
        <CourseStaffTable
          staff={courseStaff.filter((staffMember) => {
            const searchTermLower = searchTerm.toLowerCase();
            const fullName = `${staffMember.firstName} ${staffMember.lastName}`;
            if (staffMember.email.toLowerCase().includes(searchTermLower)) {
              return true;
            } else if (
              staffMember.githubLogin?.toLowerCase().includes(searchTermLower)
            ) {
              return true;
            } else if (fullName.toLowerCase().includes(searchTermLower)) {
              return true;
            }
            return false;
          })}
          currentUser={currentUser}
          courseId={courseId}
          testIdPrefix={`${testIdPrefix}-CourseStaffTable`}
          isInstructor={isInstructor}
          instructorEmail={instructorEmail}
        />
      </Row>
      <CourseEmailsCard
        courseId={courseId}
        type="STAFF"
        testIdPrefix={`${testIdPrefix}-StaffEmailsCard`}
      />
    </div>
  );
}
