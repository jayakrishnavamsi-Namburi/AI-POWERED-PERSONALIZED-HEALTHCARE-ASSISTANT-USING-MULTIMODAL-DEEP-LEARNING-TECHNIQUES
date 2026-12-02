import React, { useState, useRef, useEffect } from "react";

export default function MedicalUploader({
  // Callback (supports both onFileSelected and onFileSelect)
  onFileSelected,
  onFileSelect,
  // File types (supports string e.g. ".pdf,.jpg,.png" or array)
  acceptedTypes,
  accept,
  // Size limit (bytes or MB)
  maxSizeBytes,
  maxSizeMB,
  // Labels
  title,
  label,
  subtitle,
  hint,
  iconType = "report", // "xray" | "mri" | "report" | "rx" | "prescription"
  selectedFile = null,
  onClear = null,
  uploadProgress = null, // number 0-100 or null
  isUploading = false,
}) {
  const fileCallback = onFileSelected || onFileSelect;

  const rawAccept =
    acceptedTypes ||
    accept || [
      "image/jpeg",
      "image/png",
      "image/jpg",
      "image/webp",
      "application/pdf",
      ".pdf",
      ".jpg",
      ".jpeg",
      ".png",
      ".webp",
      ".dcm",
    ];

  const acceptString = Array.isArray(rawAccept)
    ? rawAccept.join(",")
    : String(rawAccept);

  const sizeLimit =
    maxSizeBytes ||
    (maxSizeMB ? maxSizeMB * 1024 * 1024 : 20 * 1024 * 1024);

  const mainTitle = title || label || "Upload Medical Document";
  const mainSubtitle =
    subtitle || hint || "Drag & drop your medical file or click to browse";

  const [isDragging, setIsDragging] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [validationError, setValidationError] = useState("");
  const inputRef = useRef(null);

  useEffect(() => {
    if (selectedFile && selectedFile.type?.startsWith("image/")) {
      const url = URL.createObjectURL(selectedFile);
      setPreviewUrl(url);
      return () => URL.revokeObjectURL(url);
    } else {
      setPreviewUrl(null);
    }
  }, [selectedFile]);

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isUploading) setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const validateAndProcessFile = (file) => {
    setValidationError("");
    if (!file) return;

    if (file.size > sizeLimit) {
      setValidationError(
        `File is too large (${(file.size / (1024 * 1024)).toFixed(1)} MB). Maximum allowed size is ${(
          sizeLimit /
          (1024 * 1024)
        ).toFixed(0)} MB.`
      );
      return;
    }

    if (fileCallback) {
      fileCallback(file);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (isUploading) return;

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      validateAndProcessFile(e.dataTransfer.files[0]);
    }
  };

  const handleInputChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      validateAndProcessFile(e.target.files[0]);
    }
  };

  const handleRemove = (e) => {
    e.stopPropagation();
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl(null);
    setValidationError("");
    if (inputRef.current) inputRef.current.value = "";
    if (onClear) onClear();
  };

  const isPdf =
    selectedFile?.type === "application/pdf" ||
    selectedFile?.name?.toLowerCase().endsWith(".pdf");

  const renderIcon = () => {
    if (iconType === "mri") {
      return (
        <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="10" />
          <circle cx="12" cy="12" r="4" />
          <line x1="4.93" y1="4.93" x2="9.17" y2="9.17" />
          <line x1="14.83" y1="14.83" x2="19.07" y2="19.07" />
        </svg>
      );
    }
    if (iconType === "rx" || iconType === "prescription") {
      return (
        <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z" />
          <path d="m8.5 8.5 7 7" />
        </svg>
      );
    }
    if (iconType === "report" || isPdf) {
      return (
        <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="16" y1="13" x2="8" y2="13" />
          <line x1="16" y1="17" x2="8" y2="17" />
          <polyline points="10 9 9 9 8 9" />
        </svg>
      );
    }
    return (
      <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
        <circle cx="8.5" cy="8.5" r="1.5" />
        <polyline points="21 15 16 10 5 21" />
      </svg>
    );
  };

  return (
    <div style={{ width: "100%" }}>
      {/* ERROR NOTICE */}
      {validationError && (
        <div
          style={{
            padding: "10px 14px",
            borderRadius: "8px",
            backgroundColor: "#FEF2F2",
            border: "1px solid #FCA5A5",
            color: "#991B1B",
            fontSize: "13px",
            marginBottom: "14px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <span>{validationError}</span>
          <button
            type="button"
            onClick={() => setValidationError("")}
            style={{ background: "none", border: "none", cursor: "pointer", color: "#991B1B", fontWeight: 700 }}
          >
            ✕
          </button>
        </div>
      )}

      {/* UPLOAD ZONE */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => {
          if (!isUploading) inputRef.current?.click();
        }}
        style={{
          border: isDragging
            ? "2px dashed #2563EB"
            : selectedFile
            ? "1.5px solid #2563EB"
            : "2px dashed #CBD5E1",
          borderRadius: "16px",
          backgroundColor: isDragging
            ? "#EFF6FF"
            : selectedFile
            ? "#FFFFFF"
            : "#F8FAFC",
          padding: selectedFile ? "20px" : "36px 24px",
          textAlign: "center",
          cursor: isUploading ? "not-allowed" : "pointer",
          transition: "all 0.2s ease-in-out",
          position: "relative",
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept={acceptString}
          onChange={handleInputChange}
          disabled={isUploading}
          style={{ display: "none" }}
        />

        {/* IF A FILE IS CURRENTLY SELECTED */}
        {selectedFile ? (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "16px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Preview"
                  style={{
                    width: "70px",
                    height: "70px",
                    borderRadius: "10px",
                    objectFit: "cover",
                    border: "1px solid #E2E8F0",
                    backgroundColor: "#000000",
                  }}
                />
              ) : (
                <div
                  style={{
                    width: "60px",
                    height: "60px",
                    borderRadius: "10px",
                    backgroundColor: isPdf ? "#FEF2F2" : "#EFF6FF",
                    color: isPdf ? "#DC2626" : "#2563EB",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {renderIcon()}
                </div>
              )}

              <div style={{ textAlign: "left" }}>
                <strong style={{ fontSize: "14px", color: "#0A2540", display: "block" }}>
                  {selectedFile.name}
                </strong>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", marginTop: "4px" }}>
                  <span style={{ fontSize: "12px", color: "#64748B" }}>
                    {(selectedFile.size / 1024).toFixed(1)} KB • {selectedFile.type || "Document"}
                  </span>
                  <span
                    style={{
                      display: "inline-block",
                      fontSize: "11px",
                      fontWeight: 700,
                      padding: "2px 8px",
                      borderRadius: "4px",
                      backgroundColor: "#DCFCE7",
                      color: "#15803D",
                    }}
                  >
                    File Ready
                  </span>
                </div>
              </div>
            </div>

            <div style={{ display: "flex", gap: "8px" }} onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                disabled={isUploading}
                onClick={() => inputRef.current?.click()}
                style={{
                  padding: "6px 14px",
                  fontSize: "12px",
                  fontWeight: 600,
                  borderRadius: "8px",
                  border: "1px solid #CBD5E1",
                  backgroundColor: "#FFFFFF",
                  color: "#0A2540",
                  cursor: isUploading ? "not-allowed" : "pointer",
                }}
              >
                Change File
              </button>
              <button
                type="button"
                disabled={isUploading}
                onClick={handleRemove}
                style={{
                  padding: "6px 14px",
                  fontSize: "12px",
                  fontWeight: 600,
                  borderRadius: "8px",
                  border: "1px solid #FCA5A5",
                  backgroundColor: "#FEF2F2",
                  color: "#DC2626",
                  cursor: isUploading ? "not-allowed" : "pointer",
                }}
              >
                Remove
              </button>
            </div>
          </div>
        ) : (
          /* DEFAULT EMPTY DRAG/DROP STATE */
          <div style={{ pointerEvents: "none" }}>
            <div
              style={{
                width: "60px",
                height: "60px",
                borderRadius: "16px",
                backgroundColor: isDragging ? "#FFFFFF" : "#EFF6FF",
                color: "#2563EB",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 auto 14px",
                transition: "transform 0.2s ease",
                transform: isDragging ? "scale(1.1)" : "scale(1)",
              }}
            >
              {renderIcon()}
            </div>

            <h3 style={{ fontSize: "16px", fontWeight: 700, color: "#0A2540", margin: "0 0 6px" }}>
              {mainTitle}
            </h3>
            <p style={{ fontSize: "13px", color: "#64748B", margin: "0 0 16px" }}>
              {mainSubtitle}
            </p>

            <button
              type="button"
              style={{
                fontWeight: 600,
                fontSize: "12px",
                borderRadius: "8px",
                padding: "8px 18px",
                backgroundColor: "#0A2540",
                color: "#FFFFFF",
                border: "none",
                cursor: "pointer",
              }}
            >
              Browse from Computer
            </button>

            <div style={{ marginTop: "12px", fontSize: "11px", color: "#94A3B8" }}>
              Supported formats: PDF, JPG, PNG, WEBP • Max size: {(sizeLimit / (1024 * 1024)).toFixed(0)}MB
            </div>
          </div>
        )}

        {/* UPLOAD PROGRESS BAR */}
        {(isUploading || uploadProgress !== null) && (
          <div style={{ marginTop: "16px", textAlign: "center" }}>
            <div
              style={{
                height: "6px",
                borderRadius: "3px",
                backgroundColor: "#E2E8F0",
                overflow: "hidden",
                position: "relative",
              }}
            >
              <div
                style={{
                  height: "100%",
                  width: uploadProgress !== null ? `${uploadProgress}%` : "100%",
                  backgroundColor: "#2563EB",
                  transition: "width 0.3s ease",
                  animation: uploadProgress === null ? "pulse 1.5s infinite" : "none",
                }}
              />
            </div>
            <span style={{ fontSize: "12px", color: "#2563EB", fontWeight: 600, marginTop: "8px", display: "inline-block" }}>
              Analyzing document with AI... Please wait
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
