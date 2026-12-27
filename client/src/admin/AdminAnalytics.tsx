import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";

type Overview = {
  totalStudents: number;
  confirmedBookings: number;
  upcomingSlots: number;
  availableCapacity: number;
  totalScheduledCapacity: number;
  totalConfirmedBookings: number;
  utilizationPercentage: number;
  slotUtilization: {
    used: number;
    remaining: number;
    percentage: number;
  };
  scheduleStatus: {
    name: string;
    value: number;
  }[];
};

type Props = {
  overview: Overview;
};

const CHART_COLORS = ["#1b2e4b", "#e8dfc9"];

export default function AdminAnalytics({ overview }: Props) {
  const utilizationData = [
    {
      name: "Allocated places",
      value: overview.slotUtilization.used,
    },
    {
      name: "Remaining places",
      value: overview.slotUtilization.remaining,
    },
  ];

  const hasCapacity = overview.totalScheduledCapacity > 0;

  const hasScheduleData = overview.scheduleStatus.some(
    (item) => item.value > 0
  );

  return (
    <section style={styles.container} aria-labelledby="analytics-heading">
      <div style={styles.heading}>
        <h2 id="analytics-heading" style={styles.title}>
          Analytics
        </h2>
        <p style={styles.description}>
          Track scholarship slot utilization and schedule distribution.
        </p>
      </div>

      <div style={styles.chartGrid}>
        {/* Slot Utilization */}
        <div style={styles.chartCard}>
          <h3 style={styles.cardTitle}>Slot Utilization</h3>
          <p style={styles.cardDescription}>
            Allocated seats compared with total scheduled capacity.
          </p>

          {hasCapacity ? (
            <>
              <div style={styles.donutWrapper}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={utilizationData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius="62%"
                      outerRadius="82%"
                      paddingAngle={2}
                      stroke="none"
                    >
                      {utilizationData.map((entry, index) => (
                        <Cell
                          key={entry.name}
                          fill={CHART_COLORS[index]}
                        />
                      ))}
                    </Pie>

                    <Tooltip
                      formatter={(value) => [
                        `${value} seats`,
                        "Capacity",
                      ]}
                      contentStyle={styles.tooltip}
                    />

                    <Legend verticalAlign="bottom" />
                  </PieChart>
                </ResponsiveContainer>

                <div style={styles.donutCenter}>
                  <strong style={styles.donutPercent}>
                    {overview.slotUtilization.percentage}%
                  </strong>
                  <span style={styles.donutSub}>Utilized</span>
                </div>
              </div>

              <div style={styles.chartSummary}>
                <div>
                  <span style={styles.summaryLabel}>Allocated seats</span>
                  <strong style={styles.summaryValue}>
                    {overview.slotUtilization.used}
                  </strong>
                </div>

                <div>
                  <span style={styles.summaryLabel}>Remaining seats</span>
                  <strong style={styles.summaryValue}>
                    {overview.slotUtilization.remaining}
                  </strong>
                </div>
              </div>
            </>
          ) : (
            <p style={styles.emptyState}>
              No scheduled capacity available yet.
            </p>
          )}
        </div>

        {/* Schedule Status */}
        <div style={styles.chartCard}>
          <h3 style={styles.cardTitle}>Schedule Status</h3>
          <p style={styles.cardDescription}>
            Distribution of schedules by date and booking availability.
          </p>

          {hasScheduleData ? (
            <div style={styles.barWrapper}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={overview.scheduleStatus}
                  margin={{
                    top: 15,
                    right: 12,
                    left: -15,
                    bottom: 45,
                  }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#ece7dc"
                  />

                  <XAxis
                    dataKey="name"
                    angle={-20}
                    textAnchor="end"
                    interval={0}
                    tick={{ fontSize: 11, fill: "#5c6675" }}
                    height={65}
                  />

                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 12, fill: "#5c6675" }}
                  />

                  <Tooltip
                    formatter={(value) => [
                      `${value} schedules`,
                      "Count",
                    ]}
                    contentStyle={styles.tooltip}
                  />

                  <Bar
                    dataKey="value"
                    name="Schedules"
                    fill="#1b2e4b"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={60}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p style={styles.emptyState}>
              No schedules available to display.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    marginTop: 4,
    marginBottom: 16,
  },
  heading: {
    marginBottom: 18,
  },
  title: {
    fontSize: 20,
    fontWeight: 700,
    margin: "0 0 6px",
    color: "#1b2e4b",
  },
  description: {
    color: "#5c6675",
    fontSize: 14,
    margin: 0,
  },
  chartGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
    gap: 20,
  },
  chartCard: {
    minWidth: 0,
    padding: 24,
    background: "#ffffff",
    border: "1px solid #e4dfd4",
    borderRadius: 10,
    boxShadow: "0 2px 6px rgba(27, 46, 75, 0.05)",
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: 700,
    color: "#1b2e4b",
    margin: "0 0 6px",
  },
  cardDescription: {
    color: "#5c6675",
    fontSize: 13,
    lineHeight: 1.5,
    margin: "0 0 16px",
  },
  donutWrapper: {
    width: "100%",
    height: 270,
    position: "relative",
  },
  donutCenter: {
    position: "absolute",
    top: "43%",
    left: "50%",
    transform: "translate(-50%, -50%)",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    pointerEvents: "none",
    color: "#1b2e4b",
  },
  donutPercent: {
    fontSize: 26,
    fontWeight: 700,
    fontVariantNumeric: "tabular-nums",
  },
  donutSub: {
    fontSize: 12,
    color: "#8a6116",
    fontWeight: 600,
  },
  barWrapper: {
    width: "100%",
    height: 290,
  },
  chartSummary: {
    display: "flex",
    justifyContent: "space-around",
    gap: 16,
    borderTop: "1px solid #ece7dc",
    paddingTop: 16,
    textAlign: "center",
  },
  summaryLabel: {
    display: "block",
    color: "#5c6675",
    fontSize: 12,
    marginBottom: 4,
  },
  summaryValue: {
    color: "#1b2e4b",
    fontSize: 18,
    fontVariantNumeric: "tabular-nums",
  },
  emptyState: {
    minHeight: 200,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    color: "#5c6675",
    fontSize: 14,
  },
  tooltip: {
    borderRadius: 8,
    border: "1px solid #e4dfd4",
    boxShadow: "0 6px 18px rgba(27, 46, 75, 0.08)",
    fontSize: 13,
  },
};
