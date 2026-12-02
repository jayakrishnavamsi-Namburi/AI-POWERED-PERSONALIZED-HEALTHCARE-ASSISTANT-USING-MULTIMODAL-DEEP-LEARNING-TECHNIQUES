import React from "react";

const Loading = ({ message = "Loading healthcare data..." }) => {
  return (
    <div style={{
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      padding: "48px 20px"
    }}>
      <div style={{
        width: "40px",
        height: "40px",
        border: "3px solid var(--color-border)",
        borderTopColor: "var(--color-medical)",
        borderRadius: "50%",
        animation: "spin 0.75s linear infinite",
        marginBottom: "16px"
      }}></div>
      <style>{`@keyframes spin { 100% { transform: rotate(360deg); } }`}</style>
      <p style={{ fontSize: "0.875rem", color: "var(--color-text-muted)", margin: 0 }}>
        {message}
      </p>
    </div>
  );
};

export default Loading;
