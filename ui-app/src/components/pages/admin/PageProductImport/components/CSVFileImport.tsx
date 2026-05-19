import React from "react";
import Typography from "@mui/material/Typography";
import Box from "@mui/material/Box";
import CustomAlert from "./CustomAlert";

type CSVFileImportProps = {
  url: string;
  title: string;
};

export default function CSVFileImport({ url, title }: CSVFileImportProps) {
  const [file, setFile] = React.useState<File>();
  const [alertMessage, setAlertMessage] = React.useState("");
  const [isAlertOpen, setIsAlertOpen] = React.useState(false);

  const buildHttpErrorMessage = async (response: Response, fallbackMessage: string) => {
    let details = "";
    try {
      const payload = await response.json();
      if (typeof payload?.message === "string") {
        details = ` - ${payload.message}`;
      }
    } catch {
      // Ignore parsing errors and use fallback message.
    }

    return `${fallbackMessage} (code: ${response.status})${details}`;
  };

  const closeAlert = () => {
    setIsAlertOpen(false);
  };

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      const file = files[0];
      setFile(file);
    }
  };

  const removeFile = () => {
    setFile(undefined);
  };

  const uploadFile = async () => {
    if (!file) return;
    try {
      console.log("uploadFile to", url);

      const authorizationToken = localStorage.getItem("authorization_token");
      // if (!authorizationToken) {
      //   throw new Error("Missing authorization token (code: AUTH_MISSING)");
      // }

      const normalizedToken = authorizationToken?.includes(":")
        ? btoa(authorizationToken || '')
        : authorizationToken;

      const headers: HeadersInit = {
        Authorization: `Basic ${normalizedToken}`,
      };

      // Get the presigned URL
      const response = await fetch(`${url}/${encodeURIComponent(file.name)}`, {
        headers,
      });
      if (!response.ok) {
        const errorMessage = await buildHttpErrorMessage(response, "Unable to get upload URL");
        throw new Error(errorMessage);
      }

      const data = await response.json();
      console.log("File to upload: ", file.name);
      console.log("Uploading to: ", data);

      const result = await fetch(data.signedUrl, {
        method: "PUT",
        body: file,
      });

      if (!result.ok) {
        const errorMessage = await buildHttpErrorMessage(result, "Upload failed");
        throw new Error(errorMessage);
      }

      console.log("Result: ", result);
      setFile(undefined);
    } catch (error) {
      const rawCode =
        typeof error === "object" && error !== null && "code" in error
          ? String((error as { code?: string | number }).code)
          : "UNKNOWN";

      const resolvedCode =
        rawCode !== "UNKNOWN"
          ? rawCode
          : error instanceof TypeError
            ? "NETWORK/CORS"
            : "UNKNOWN";

      const baseMessage =
        error instanceof Error ? error.message : "Unexpected error during file upload";

      const message =
        baseMessage.includes("(code:")
          ? baseMessage
          : `${baseMessage} (code: ${resolvedCode})`;

      setAlertMessage(message);
      setIsAlertOpen(true);
    }
  };
  return (
    <Box>
      <CustomAlert open={isAlertOpen} message={alertMessage} onClose={closeAlert} />
      <Typography variant="h6" gutterBottom>
        {title}
      </Typography>
      {!file ? (
        <input type="file" onChange={onFileChange} />
      ) : (
        <div>
          <button onClick={removeFile}>Remove file</button>
          <button onClick={uploadFile}>Upload file</button>
        </div>
      )}
    </Box>
  );
}
