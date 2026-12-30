import { useCallback, useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { X, QrCode, RefreshCw, Users, CheckCircle } from "lucide-react";
import API from "../api/axios";

const EventAttendance = ({ event, onClose }) => {
  const [attendance, setAttendance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cameraMessage, setCameraMessage] = useState("Starting camera...");
  const [scanMessage, setScanMessage] = useState("");
  const [scanSuccess, setScanSuccess] = useState(false);

  const scannerRef = useRef(null);
  const scanLock = useRef(false);
  const resumeTimer = useRef(null);

  const authConfig = () => ({
    headers: {
      Authorization: `Bearer ${localStorage.getItem("token")}`,
    },
  });

  const loadAttendance = useCallback(async () => {
    try {
      const response = await API.get(
        `/api/registrations/attendance/${event._id}`,
        authConfig()
      );

      setAttendance(response.data);
    } catch (error) {
      setScanMessage(
        error.response?.data?.message ||
        "Unable to load attendance."
      );
    } finally {
      setLoading(false);
    }
  }, [event._id]);

  const handleScan = useCallback(async (decodedText) => {
    if (scanLock.current) return;

    scanLock.current = true;

    try {
      scannerRef.current?.pause(true);
    } catch {
      // Scanner may already be paused.
    }

    setScanMessage("Checking ticket...");
    setScanSuccess(false);

    try {
      const response = await API.post(
        "/api/registrations/check-in",
        { qrValue: decodedText },
        authConfig()
      );

      setScanSuccess(true);
      setScanMessage(
        `Welcome, ${response.data.attendee.name}! Attendance marked successfully.`
      );

      await loadAttendance();
    } catch (error) {
      const data = error.response?.data;

      setScanSuccess(false);
      setScanMessage(
        data?.message || "Unable to verify this ticket."
      );

      if (data?.alreadyCheckedIn) {
        await loadAttendance();
      }
    } finally {
      resumeTimer.current = window.setTimeout(() => {
        scanLock.current = false;

        try {
          scannerRef.current?.resume();
        } catch {
          // Scanner may have been stopped.
        }
      }, 2200);
    }
  }, [loadAttendance]);

  useEffect(() => {
    loadAttendance();
  }, [loadAttendance]);

  useEffect(() => {
    let cancelled = false;

    const startScanner = async () => {
      const scanner = new Html5Qrcode("passentry-qr-reader");
      scannerRef.current = scanner;

      try {
        await scanner.start(
          { facingMode: "environment" },
          {
            fps: 10,
            qrbox: { width: 230, height: 230 },
          },
          handleScan,
          () => {}
        );

        if (!cancelled) {
          setCameraMessage("Camera ready. Scan a student ticket.");
        }
      } catch (error) {
        if (!cancelled) {
          setCameraMessage(
            "Camera could not start. Allow camera permission and try again."
          );
        }
      }
    };

    startScanner();

    return () => {
      cancelled = true;
      window.clearTimeout(resumeTimer.current);

      const scanner = scannerRef.current;
      scannerRef.current = null;

      if (scanner) {
        const stopScanner = async () => {
          try {
            if (scanner.isScanning) {
              await scanner.stop();
            }
            scanner.clear();
          } catch {
            // Scanner may already be stopped.
          }
        };

        stopScanner();
      }
    };
  }, [handleScan]);

  const formatTime = (date) => {
    if (!date) return "—";

    return new Date(date).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  return (
    <section className="attendance-panel">
      <style>{`
        .attendance-panel {
          background: #202020;
          border: 1px solid #49382B;
          border-radius: 14px;
          padding: 24px;
          margin: 25px 0 35px;
          color: #F5F1EB;
        }

        .attendance-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          margin-bottom: 20px;
        }

        .attendance-heading h2 {
          margin: 0 0 5px;
          font-size: 21px;
        }

        .attendance-heading p {
          color: #B5ADA5;
          margin: 0;
          font-size: 12px;
        }

        .attendance-close {
          background: transparent;
          color: #B5ADA5;
          border: 0;
          cursor: pointer;
        }

        .attendance-stats {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 12px;
          margin-bottom: 22px;
        }

        .attendance-stat {
          background: #191919;
          border: 1px solid #49382B;
          border-radius: 9px;
          padding: 16px;
        }

        .attendance-stat span {
          color: #B5ADA5;
          font-size: 11px;
          display: block;
          margin-bottom: 7px;
        }

        .attendance-stat strong {
          font-size: 24px;
        }

        .attendance-scanner {
          max-width: 520px;
          margin: 0 auto 25px;
          padding: 18px;
          background: #191919;
          border: 1px solid #49382B;
          border-radius: 10px;
          text-align: center;
        }

        .attendance-scanner h3 {
          font-size: 15px;
          margin: 0 0 12px;
        }

        #passentry-qr-reader {
          width: 100%;
          overflow: hidden;
        }

        #passentry-qr-reader video {
          border-radius: 8px;
        }

        .attendance-camera-message {
          font-size: 12px;
          color: #B5ADA5;
          margin: 12px 0 0;
        }

        .attendance-result {
          padding: 12px;
          margin-top: 13px;
          border-radius: 8px;
          font-size: 12px;
          line-height: 1.5;
          background: #38201E;
          color: #F2B4AA;
        }

        .attendance-result.success {
          background: #1E3026;
          color: #B9E0C5;
        }

        .attendance-list-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
          margin: 25px 0 12px;
        }

        .attendance-list-heading h3 {
          font-size: 16px;
          margin: 0;
        }

        .attendance-refresh {
          display: inline-flex;
          gap: 6px;
          align-items: center;
          padding: 8px 11px;
          background: #242424;
          border: 1px solid #49382B;
          color: #F5F1EB;
          border-radius: 7px;
          cursor: pointer;
        }

        .attendance-table-wrap {
          overflow-x: auto;
        }

        .attendance-table {
          width: 100%;
          border-collapse: collapse;
          min-width: 550px;
          font-size: 12px;
        }

        .attendance-table th,
        .attendance-table td {
          text-align: left;
          padding: 12px 10px;
          border-bottom: 1px solid #40352D;
        }

        .attendance-table th {
          color: #E6A36B;
          font-weight: 600;
        }

        .attendance-table td {
          color: #D9D0C7;
        }

        .attendance-present {
          color: #9BD4AC !important;
          font-weight: 700;
        }

        .attendance-absent {
          color: #E6A36B !important;
        }

        @media(max-width: 600px) {
          .attendance-panel { padding: 16px; }
          .attendance-stats { gap: 7px; }
          .attendance-stat { padding: 11px; }
          .attendance-stat strong { font-size: 20px; }
        }
      `}</style>

      <div className="attendance-heading">
        <div>
          <h2>Event Attendance</h2>
          <p>{event.title}</p>
        </div>

        <button
          className="attendance-close"
          onClick={onClose}
          type="button"
          aria-label="Close attendance"
        >
          <X />
        </button>
      </div>

      <div className="attendance-stats">
        <div className="attendance-stat">
          <span>Total Registered</span>
          <strong>{attendance?.totalRegistered ?? 0}</strong>
        </div>

        <div className="attendance-stat">
          <span>Present</span>
          <strong>{attendance?.presentCount ?? 0}</strong>
        </div>

        <div className="attendance-stat">
          <span>Not Checked In</span>
          <strong>{attendance?.absentCount ?? 0}</strong>
        </div>
      </div>

      <div className="attendance-scanner">
        <QrCode size={27} color="#E6A36B" />
        <h3>Scan Student Ticket</h3>

        <div id="passentry-qr-reader" />

        <p className="attendance-camera-message">
          {cameraMessage}
        </p>

        {scanMessage && (
          <div
            className={`attendance-result ${
              scanSuccess ? "success" : ""
            }`}
          >
            {scanMessage}
          </div>
        )}
      </div>

      <div className="attendance-list-heading">
        <h3>
          <Users
            size={17}
            style={{ verticalAlign: "middle", marginRight: 7 }}
          />
          Registered Students
        </h3>

        <button
          className="attendance-refresh"
          onClick={loadAttendance}
          type="button"
        >
          <RefreshCw size={13} />
          Refresh
        </button>
      </div>

      {loading ? (
        <p>Loading attendance...</p>
      ) : !attendance?.attendees?.length ? (
        <p>No confirmed registrations yet.</p>
      ) : (
        <div className="attendance-table-wrap">
          <table className="attendance-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Roll Number</th>
                <th>Activity</th>
                <th>Status</th>
                <th>Check-in Time</th>
              </tr>
            </thead>

            <tbody>
              {attendance.attendees.map((student) => (
                <tr key={student._id}>
                  <td>
                    <strong>{student.name}</strong>
                    <br />
                    {student.email}
                  </td>

                  <td>{student.rollNumber || "—"}</td>
                  <td>{student.activity}</td>

                  <td
                    className={
                      student.status === "checked_in"
                        ? "attendance-present"
                        : "attendance-absent"
                    }
                  >
                    {student.status === "checked_in"
                      ? "Present"
                      : "Not checked in"}
                  </td>

                  <td>
                    {formatTime(student.checkedInAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};

export default EventAttendance;