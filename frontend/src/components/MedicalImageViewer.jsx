import React, { useState, useRef } from "react";

export default function MedicalImageViewer({
  imageUrl,
  annotatedImageUrl = null,
  regions = [],
  originalWidth = null,
  originalHeight = null,
  title = "Diagnostic View",
  showControls = true,
  downloadFilename = "xray-analysis.jpg",
}) {
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [invert, setInvert] = useState(false);
  const [activeTab, setActiveTab] = useState(annotatedImageUrl ? "overlay" : "original"); // "overlay" | "plotted" | "original"
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [hoveredRegion, setHoveredRegion] = useState(null);
  const containerRef = useRef(null);

  const handleZoomIn = () => setZoom((z) => Math.min(z + 0.25, 4));
  const handleZoomOut = () => setZoom((z) => Math.max(z - 0.25, 0.5));
  const handleRotate = () => setRotation((r) => (r + 90) % 360);
  const handleReset = () => {
    setZoom(1);
    setRotation(0);
    setBrightness(100);
    setContrast(100);
    setInvert(false);
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  const handleDownload = () => {
    const targetUrl = activeTab === "plotted" && annotatedImageUrl ? annotatedImageUrl : imageUrl;
    const a = document.createElement("a");
    a.href = targetUrl;
    a.download = downloadFilename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const currentDisplayImage =
    activeTab === "plotted" && annotatedImageUrl ? annotatedImageUrl : imageUrl;

  return (
    <div
      ref={containerRef}
      style={{
        borderRadius: "16px",
        backgroundColor: "#0B0F19",
        border: "1px solid var(--color-border)",
        overflow: "hidden",
        boxShadow: "0 8px 30px rgba(0, 0, 0, 0.25)",
        display: "flex",
        flexDirection: "column",
        color: "#F8FAFC",
      }}
    >
      {/* TOP VIEWER TOOLBAR */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "12px 18px",
          backgroundColor: "#111827",
          borderBottom: "1px solid rgba(255, 255, 255, 0.1)",
          flexWrap: "wrap",
          gap: "10px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <span style={{ fontSize: "13px", fontWeight: 700, letterSpacing: "0.5px" }}>
            {title}
          </span>
          {regions.length > 0 && (
            <span
              style={{
                fontSize: "11px",
                fontWeight: 700,
                padding: "2px 8px",
                borderRadius: "12px",
                backgroundColor: "#DC2626",
                color: "#FFFFFF",
              }}
            >
              {regions.length} Fracture Region{regions.length > 1 ? "s" : ""}
            </span>
          )}
        </div>

        {/* VIEW MODE TABS */}
        <div style={{ display: "flex", gap: "4px", backgroundColor: "#1F2937", padding: "3px", borderRadius: "8px" }}>
          {regions.length > 0 && (
            <button
              onClick={() => setActiveTab("overlay")}
              style={{
                padding: "4px 10px",
                borderRadius: "6px",
                border: "none",
                fontSize: "11px",
                fontWeight: 600,
                backgroundColor: activeTab === "overlay" ? "var(--color-primary)" : "transparent",
                color: "#FFFFFF",
                cursor: "pointer",
              }}
            >
              Interactive Box
            </button>
          )}

          {annotatedImageUrl && (
            <button
              onClick={() => setActiveTab("plotted")}
              style={{
                padding: "4px 10px",
                borderRadius: "6px",
                border: "none",
                fontSize: "11px",
                fontWeight: 600,
                backgroundColor: activeTab === "plotted" ? "var(--color-primary)" : "transparent",
                color: "#FFFFFF",
                cursor: "pointer",
              }}
            >
              AI Annotated
            </button>
          )}

          <button
            onClick={() => setActiveTab("original")}
            style={{
              padding: "4px 10px",
              borderRadius: "6px",
              border: "none",
              fontSize: "11px",
              fontWeight: 600,
              backgroundColor: activeTab === "original" ? "var(--color-primary)" : "transparent",
              color: "#FFFFFF",
              cursor: "pointer",
            }}
          >
            Original X-Ray
          </button>
        </div>

        {/* ACTION BUTTONS */}
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <button
            onClick={handleDownload}
            className="btn btn-sm"
            style={{
              backgroundColor: "rgba(255, 255, 255, 0.1)",
              color: "#FFFFFF",
              fontSize: "11px",
              fontWeight: 600,
              borderRadius: "6px",
            }}
            title="Download scan"
          >
            Download
          </button>
          <button
            onClick={toggleFullscreen}
            className="btn btn-sm"
            style={{
              backgroundColor: "rgba(255, 255, 255, 0.1)",
              color: "#FFFFFF",
              fontSize: "11px",
              borderRadius: "6px",
            }}
            title="Toggle fullscreen"
          >
            {isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
          </button>
        </div>
      </div>

      {/* MAIN VIEWPORT STAGE */}
      <div
        style={{
          position: "relative",
          minHeight: "440px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
          backgroundColor: "#030712",
          padding: "20px",
        }}
      >
        <div
          style={{
            position: "relative",
            display: "inline-block",
            transform: `scale(${zoom}) rotate(${rotation}deg)`,
            filter: `brightness(${brightness}%) contrast(${contrast}%) ${invert ? "invert(100%)" : ""}`,
            transition: "transform 0.15s ease-out, filter 0.15s ease",
            maxWidth: "100%",
            maxHeight: "65vh",
          }}
        >
          <img
            src={currentDisplayImage}
            alt="Medical Scan"
            style={{
              display: "block",
              maxWidth: "100%",
              maxHeight: "65vh",
              objectFit: "contain",
              borderRadius: "4px",
            }}
          />

          {/* INTERACTIVE SVG BOUNDING BOXES (when activeTab is overlay and original coordinates exist) */}
          {activeTab === "overlay" && regions && regions.length > 0 && originalWidth && originalHeight && (
            <svg
              viewBox={`0 0 ${originalWidth} ${originalHeight}`}
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "100%",
                height: "100%",
                pointerEvents: "none",
              }}
            >
              {regions.map((reg, idx) => {
                const x = reg.x1;
                const y = reg.y1;
                const width = reg.x2 - reg.x1;
                const height = reg.y2 - reg.y1;
                const confPercent = reg.confidence ? `${Math.round(reg.confidence * 100)}%` : "";
                const isHovered = hoveredRegion === idx;

                return (
                  <g key={idx}>
                    {/* Bounding Rectangle */}
                    <rect
                      x={x}
                      y={y}
                      width={width}
                      height={height}
                      fill={isHovered ? "rgba(239, 68, 68, 0.25)" : "rgba(239, 68, 68, 0.12)"}
                      stroke="#EF4444"
                      strokeWidth={Math.max(2, Math.round(originalWidth / 300))}
                      strokeDasharray={isHovered ? "none" : "none"}
                      style={{ cursor: "pointer", pointerEvents: "all" }}
                      onMouseEnter={() => setHoveredRegion(idx)}
                      onMouseLeave={() => setHoveredRegion(null)}
                    />

                    {/* Label Pill Header */}
                    <rect
                      x={x}
                      y={Math.max(0, y - Math.round(originalWidth / 22))}
                      width={Math.round(originalWidth / 4.5)}
                      height={Math.round(originalWidth / 24)}
                      fill="#DC2626"
                      rx="3"
                    />

                    <text
                      x={x + 6}
                      y={Math.max(0, y - Math.round(originalWidth / 22)) + Math.round(originalWidth / 32)}
                      fill="#FFFFFF"
                      fontSize={Math.max(12, Math.round(originalWidth / 36))}
                      fontWeight="700"
                      fontFamily="system-ui, sans-serif"
                    >
                      {reg.class || "Fracture"} {confPercent && `• ${confPercent}`}
                    </text>
                  </g>
                );
              })}
            </svg>
          )}
        </div>
      </div>

      {/* BOTTOM CONTROLS STRIP */}
      {showControls && (
        <div
          style={{
            padding: "12px 18px",
            backgroundColor: "#111827",
            borderTop: "1px solid rgba(255, 255, 255, 0.1)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "12px",
            fontSize: "12px",
          }}
        >
          {/* ZOOM & ROTATE BUTTONS */}
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <span style={{ color: "#94A3B8" }}>Zoom:</span>
            <button
              onClick={handleZoomOut}
              className="btn btn-sm btn-dark"
              style={{ padding: "2px 8px", fontSize: "12px" }}
              title="Zoom Out"
            >
              -
            </button>
            <span style={{ minWidth: "40px", textAlign: "center", fontWeight: 700 }}>
              {Math.round(zoom * 100)}%
            </span>
            <button
              onClick={handleZoomIn}
              className="btn btn-sm btn-dark"
              style={{ padding: "2px 8px", fontSize: "12px" }}
              title="Zoom In"
            >
              +
            </button>
            <button
              onClick={handleRotate}
              className="btn btn-sm btn-dark"
              style={{ padding: "2px 8px", fontSize: "11px", marginLeft: "6px" }}
              title="Rotate 90°"
            >
              Rotate 90°
            </button>
          </div>

          {/* RADIOGRAPHIC ADJUSTMENTS (BRIGHTNESS & CONTRAST) */}
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <span style={{ color: "#94A3B8" }}>Brightness:</span>
              <input
                type="range"
                min="50"
                max="150"
                value={brightness}
                onChange={(e) => setBrightness(Number(e.target.value))}
                style={{ width: "70px", accentColor: "var(--color-primary)" }}
              />
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <span style={{ color: "#94A3B8" }}>Contrast:</span>
              <input
                type="range"
                min="50"
                max="150"
                value={contrast}
                onChange={(e) => setContrast(Number(e.target.value))}
                style={{ width: "70px", accentColor: "var(--color-primary)" }}
              />
            </div>

            <button
              onClick={() => setInvert(!invert)}
              className="btn btn-sm"
              style={{
                backgroundColor: invert ? "var(--color-primary)" : "rgba(255, 255, 255, 0.1)",
                color: "#FFFFFF",
                fontSize: "11px",
                padding: "3px 8px",
              }}
            >
              Invert
            </button>

            <button
              onClick={handleReset}
              className="btn btn-sm btn-link text-secondary"
              style={{ fontSize: "11px", textDecoration: "none" }}
            >
              Reset
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
