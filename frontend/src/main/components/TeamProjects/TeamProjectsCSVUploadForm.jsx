import React from "react";
import { Button, Form } from "react-bootstrap";
import { useForm } from "react-hook-form";

export default function TeamProjectsCSVUploadForm({ submitAction }) {
  const {
    register,
    formState: { errors },
    handleSubmit,
  } = useForm();

  const testIdPrefix = "TeamProjectsCSVUploadForm";

  return (
    <Form onSubmit={handleSubmit(submitAction)}>
      <Form.Group className="mb-2">
        <Form.Label htmlFor="teamProjectsUpload">
          Please select a CSV file to upload.
        </Form.Label>
        <Form.Control
          data-testid={`${testIdPrefix}-upload`}
          id="teamProjectsUpload"
          type="file"
          accept=".csv"
          isInvalid={Boolean(errors.upload)}
          {...register("upload", { required: true })}
        />
        <Form.Control.Feedback type="invalid">
          {errors.upload && "A team projects CSV file is required."}
        </Form.Control.Feedback>
      </Form.Group>
      <Button
        type="submit"
        data-testid={`${testIdPrefix}-submit`}
        className="mt-3"
      >
        Upload
      </Button>
    </Form>
  );
}
