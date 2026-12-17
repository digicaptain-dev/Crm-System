import { useEffect, useRef, useState } from "react";
import "../../styles/deals/deal-filters.css";

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function toDateKey(year, month, day) {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function formatShortDate(dateKey) {
  if (!dateKey) return "";
  const [y, m, d] = dateKey.split("-").map(Number);
  if (!y || !m || !d) return dateKey;
  return new Date(y, m - 1, d).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function DealFilters({
  search,
  setSearch,
  stage,
  setStage,
  stages = [],
  priority,
  setPriority,
  pipeline,
  setPipeline,
  pipelines = [],
  assignedUser,
  setAssignedUser,
  users = [],
  sortOrder = "newest",
  setSortOrder,
  dateRange = { start: "", end: "" },
  setDateRange,
  onReset,
  isAdmin = false,
  view = "table",
  setView,
}) {
  const [showCalendar, setShowCalendar] = useState(false);
  const [isCustomSelected, setIsCustomSelected] = useState(Boolean(dateRange?.start));
  const [draftStart, setDraftStart] = useState(dateRange?.start || "");
  const [draftEnd, setDraftEnd] = useState(dateRange?.end || "");
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const base = dateRange?.start ? new Date(`${dateRange.start}T00:00:00`) : new Date();
    return { year: base.getFullYear(), month: base.getMonth() };
  });

  const calendarWrapRef = useRef(null);

  useEffect(() => {
    if (!dateRange?.start && !showCalendar) {
      setIsCustomSelected(false);
    }
  }, [dateRange?.start, showCalendar]);

  useEffect(() => {
    if (!showCalendar) return;
    const handleOutsideClick = (e) => {
      if (calendarWrapRef.current && !calendarWrapRef.current.contains(e.target)) {
        setShowCalendar(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [showCalendar]);

  const hasActiveFilters = Boolean(
    search ||
      stage ||
      priority ||
      pipeline ||
      assignedUser ||
      sortOrder !== "newest" ||
      dateRange?.start ||
      dateRange?.end
  );

  const openCalendarPopover = () => {
    setDraftStart(dateRange?.start || "");
    setDraftEnd(dateRange?.end || "");
    const base = dateRange?.start ? new Date(`${dateRange.start}T00:00:00`) : new Date();
    setCalendarMonth({ year: base.getFullYear(), month: base.getMonth() });
    setShowCalendar(true);
  };

  const handleSortSelectChange = (e) => {
    const val = e.target.value;
    if (val === "custom") {
      setIsCustomSelected(true);
      openCalendarPopover();
      return;
    }
    setIsCustomSelected(false);
    setShowCalendar(false);
    if (setSortOrder) setSortOrder(val);
  };

  const handleDayClick = (dateKey) => {
    if (!draftStart || (draftStart && draftEnd)) {
      setDraftStart(dateKey);
      setDraftEnd("");
      return;
    }
    if (dateKey === draftStart) {
      setDraftEnd("");
      return;
    }
    if (dateKey < draftStart) {
      setDraftEnd(draftStart);
      setDraftStart(dateKey);
    } else {
      setDraftEnd(dateKey);
    }
  };

  const handleApplyDateRange = () => {
    if (setDateRange) {
      setDateRange({ start: draftStart, end: draftEnd });
    }
    setShowCalendar(false);
  };

  const handleClearDateRange = (e) => {
    if (e) e.stopPropagation();
    setDraftStart("");
    setDraftEnd("");
    setIsCustomSelected(false);
    setShowCalendar(false);
    if (setDateRange) {
      setDateRange({ start: "", end: "" });
    }
  };

  const shiftMonth = (delta) => {
    setCalendarMonth((prev) => {
      const next = new Date(prev.year, prev.month + delta, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  };

  const firstWeekday = new Date(calendarMonth.year, calendarMonth.month, 1).getDay();
  const daysInMonth = new Date(calendarMonth.year, calendarMonth.month + 1, 0).getDate();
  const today = new Date();
  const todayKey = toDateKey(today.getFullYear(), today.getMonth(), today.getDate());

  const dateChipLabel = dateRange?.start
    ? dateRange?.end
      ? `${formatShortDate(dateRange.start)} – ${formatShortDate(dateRange.end)}`
      : formatShortDate(dateRange.start)
    : "Pick date(s)";

  return (
    <div className="deal-filters-toolbar">
      <div className="deal-filter-left-group">
        {/* Search */}
        <div className="deal-filter-search">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="text"
            className="deal-search-input"
            placeholder="Search deals, company, contacts..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {/* Stage Dropdown */}
        <select
          className="deal-select-filter"
          value={stage}
          onChange={(e) => setStage(e.target.value)}
        >
          <option value="">All Stages</option>
          {stages.map((st) => (
            <option key={st.stage_id || st.stage_name} value={st.stage_id || st.stage_name}>
              {st.stage_name}
            </option>
          ))}
        </select>

        {/* Priority Dropdown */}
        <select
          className="deal-select-filter"
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
        >
          <option value="">All Priorities</option>
          <option value="High">High Priority</option>
          <option value="Medium">Medium Priority</option>
          <option value="Low">Low Priority</option>
        </select>

        {/* Pipeline Selector (if multiple exist) */}
        {pipelines.length > 1 && (
          <select
            className="deal-select-filter"
            value={pipeline}
            onChange={(e) => setPipeline(e.target.value)}
          >
            <option value="">All Pipelines</option>
            {pipelines.map((p) => (
              <option key={p.pipeline_id} value={p.pipeline_id}>
                {p.pipeline_name}
              </option>
            ))}
          </select>
        )}

        {/* Assigned User Filter (Admin Only) */}
        {isAdmin && users.length > 0 && (
          <select
            className="deal-select-filter"
            value={assignedUser}
            onChange={(e) => setAssignedUser(e.target.value)}
          >
            <option value="">All Assignees</option>
            {users.map((u) => (
              <option key={u.user_id} value={u.user_id}>
                {u.name || u.email}
              </option>
            ))}
          </select>
        )}

        {/* Sort & Custom Date Range Filter */}
        <div className="deal-date-sort-wrap" ref={calendarWrapRef}>
          <select
            className="deal-select-filter"
            aria-label="Sort deals by date"
            value={isCustomSelected ? "custom" : sortOrder}
            onChange={handleSortSelectChange}
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="custom">Custom range</option>
          </select>

          {(dateRange?.start || isCustomSelected) && (
            <button
              type="button"
              className="deal-date-range-chip"
              onClick={() => (showCalendar ? setShowCalendar(false) : openCalendarPopover())}
              title="Select date or date range"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
              <span>{dateChipLabel}</span>
              {dateRange?.start && (
                <span
                  className="deal-date-chip-clear"
                  role="button"
                  aria-label="Clear date range"
                  onClick={handleClearDateRange}
                >
                  ×
                </span>
              )}
            </button>
          )}

          {showCalendar && (
            <div className="deal-calendar-popover" role="dialog" aria-label="Select date or range">
              <div className="deal-calendar-header">
                <button
                  type="button"
                  className="deal-calendar-nav-btn"
                  onClick={() => shiftMonth(-1)}
                  aria-label="Previous month"
                >
                  ‹
                </button>
                <span className="deal-calendar-month-label">
                  {MONTH_NAMES[calendarMonth.month]} {calendarMonth.year}
                </span>
                <button
                  type="button"
                  className="deal-calendar-nav-btn"
                  onClick={() => shiftMonth(1)}
                  aria-label="Next month"
                >
                  ›
                </button>
              </div>

              <div className="deal-calendar-weekdays">
                {WEEKDAYS.map((day) => (
                  <span key={day}>{day}</span>
                ))}
              </div>

              <div className="deal-calendar-grid">
                {Array.from({ length: firstWeekday }).map((_, idx) => (
                  <span key={`empty-${idx}`} className="deal-calendar-day-empty" />
                ))}
                {Array.from({ length: daysInMonth }).map((_, idx) => {
                  const dayNum = idx + 1;
                  const key = toDateKey(calendarMonth.year, calendarMonth.month, dayNum);
                  const isStart = draftStart === key;
                  const isEnd = draftEnd === key;
                  const isSelected = isStart || isEnd;
                  const isInRange = Boolean(
                    draftStart && draftEnd && key > draftStart && key < draftEnd
                  );
                  const isToday = key === todayKey;

                  const classes = [
                    "deal-calendar-day",
                    isToday ? "is-today" : "",
                    isInRange ? "is-in-range" : "",
                    isSelected ? "is-selected" : "",
                    isStart && draftEnd ? "is-range-start" : "",
                    isEnd ? "is-range-end" : "",
                  ]
                    .filter(Boolean)
                    .join(" ");

                  return (
                    <button
                      key={key}
                      type="button"
                      className={classes}
                      onClick={() => handleDayClick(key)}
                    >
                      {dayNum}
                    </button>
                  );
                })}
              </div>

              <div className="deal-calendar-footer">
                <span className="deal-calendar-selection-text">
                  {draftStart
                    ? draftEnd
                      ? `${formatShortDate(draftStart)} – ${formatShortDate(draftEnd)}`
                      : `Selected: ${formatShortDate(draftStart)}`
                    : "Click a date, or two dates for a range"}
                </span>
                <div className="deal-calendar-actions">
                  <button
                    type="button"
                    className="deal-calendar-btn-clear"
                    onClick={handleClearDateRange}
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    className="deal-calendar-btn-apply"
                    onClick={handleApplyDateRange}
                  >
                    Apply
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Reset Button */}
        {hasActiveFilters && (
          <button
            type="button"
            className="deal-btn-reset-filters"
            onClick={onReset}
            title="Clear all filters"
          >
            <span>✕ Clear Filters</span>
          </button>
        )}
      </div>

      {/* Right Group: View Mode Switcher */}
      {setView && (
        <div className="deal-filter-right-group">
          <div className="deals-view-toggle">
            <button
              type="button"
              className={`view-btn ${view === "table" ? "active" : ""}`}
              onClick={() => setView("table")}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
              <span>Table</span>
            </button>
            <button
              type="button"
              className={`view-btn ${view === "cards" ? "active" : ""}`}
              onClick={() => setView("cards")}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="3" width="7" height="7" />
                <rect x="14" y="3" width="7" height="7" />
                <rect x="14" y="14" width="7" height="7" />
                <rect x="3" y="14" width="7" height="7" />
              </svg>
              <span>Cards</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default DealFilters;