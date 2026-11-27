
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

const CHART_COLORS = ["#477A58", "#DCE5DE"];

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
    <section style={styles.container}>
      <div style={styles.heading}>
        <h2 style={styles.title}>Analytics</h2>
        <p style={styles.description}>
          Understand scholarship slot allocation and schedule activity.
        </p>
      </div>

      <div style={styles.chartGrid}>
        {/* Slot Utilization */}
        <div style={styles.chartCard}>
          <h3 style={styles.cardTitle}>Slot Utilization</h3>
          <p style={styles.cardDescription}>
            Allocated places compared with total scheduled capacity.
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
                        `${value} places`,
                        "Capacity",
                      ]}
                    />

                    <Legend verticalAlign="bottom" />
                  </PieChart>
                </ResponsiveContainer>

                <div style={styles.donutCenter}>
                  <strong>
                    {overview.slotUtilization.percentage}%
                  </strong>
                  <span>Utilized</span>
                </div>
              </div>

              <div style={styles.chartSummary}>
                <div>
                  <span style={styles.summaryLabel}>
                    Allocated places
                  </span>
                  <strong>{overview.slotUtilization.used}</strong>
                </div>

                <div>
                  <span style={styles.summaryLabel}>
                    Remaining places
                  </span>
                  <strong>{overview.slotUtilization.remaining}</strong>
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
                  />

                  <XAxis
                    dataKey="name"
                    angle={-20}
                    textAnchor="end"
                    interval={0}
                    tick={{ fontSize: 11 }}
                    height={65}
                  />

                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 12 }}
                  />

                  <Tooltip
                    formatter={(value) => [
                      `${value} schedules`,
                      "Count",
                    ]}
                  />

                  <Bar
                    dataKey="value"
                    name="Schedules"
                    fill="#477A58"
                    radius={[5, 5, 0, 0]}
                    maxBarSize={65}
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
    marginTop: 36,
    marginBottom: 32,
  },
  heading: {
    marginBottom: 20,
  },
  title: {
    fontSize: 22,
    margin: "0 0 8px",
    color: "#263B30",
  },
  description: {
    color: "#68736D",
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
    padding: 22,
    background: "#FFFFFF",
    border: "1px solid #DCE4DD",
    borderRadius: 6,
  },
  cardTitle: {
    fontSize: 17,
    color: "#263B30",
    margin: "0 0 8px",
  },
  cardDescription: {
    color: "#68736D",
    fontSize: 13,
    lineHeight: 1.5,
    margin: "0 0 16px",
  },
  donutWrapper: {
    width: "100%",
    height: 280,
    position: "relative",
  },
  donutCenter: {
    position: "absolute",
    top: "42%",
    left: "50%",
    transform: "translate(-50%, -50%)",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    pointerEvents: "none",
    color: "#263B30",
  },
  barWrapper: {
    width: "100%",
    height: 300,
  },
  chartSummary: {
    display: "flex",
    justifyContent: "space-around",
    gap: 16,
    borderTop: "1px solid #E5EAE6",
    paddingTop: 16,
  },
  summaryLabel: {
    display: "block",
    color: "#68736D",
    fontSize: 12,
    marginBottom: 6,
  },
  emptyState: {
    minHeight: 200,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    color: "#68736D",
    fontSize: 14,
  },
};
