import { useState, useEffect, useRef } from "react";

const MERCHANTS = [
  { id: "MR001", name: "Spice Garden", cuisine: "North Indian", credibility: 0.42, avgKPT: 18, peakKPT: 28, offPeakKPT: 12 },
  { id: "MR002", name: "Dragon Wok", cuisine: "Chinese", credibility: 0.81, avgKPT: 11, peakKPT: 17, offPeakKPT: 8 },
  { id: "MR003", name: "Pizza Palace", cuisine: "Italian", credibility: 0.67, avgKPT: 14, peakKPT: 22, offPeakKPT: 10 },
  { id: "MR004", name: "Biryani Bros", cuisine: "Biryani", credibility: 0.29, avgKPT: 24, peakKPT: 38, offPeakKPT: 16 },
  { id: "MR005", name: "Burger Barn", cuisine: "Fast Food", credibility: 0.91, avgKPT: 8, peakKPT: 13, offPeakKPT: 6 },
];

const HOUR_LABELS = ["12AM","1","2","3","4","5","6","7","8","9","10","11","12PM","1","2","3","4","5","6","7","8","9","10","11"];
const LOAD_CURVE = [5,3,2,2,2,3,10,30,55,70,75,80,90,85,72,65,78,95,100,88,70,50,30,12];

function getTimeOfDay(hour) {
  if (hour >= 12 && hour <= 14) return "lunch";
  if (hour >= 19 && hour <= 22) return "dinner";
  return "offpeak";
}

function computeKPT(merchant, hour, riderWait, googleBusy, activeOrders) {
  const period = getTimeOfDay(hour);
  const baseKPT = period === "offpeak" ? merchant.offPeakKPT : merchant.peakKPT;
  const credAdj = (1 - merchant.credibility) * 4;
  const loadAdj = (googleBusy / 100) * 5;
  const orderAdj = Math.min(activeOrders * 0.3, 6);
  const raw = baseKPT + credAdj + loadAdj + orderAdj;
  const naive = baseKPT + riderWait;
  return { predicted: Math.round(raw), naive: Math.round(naive), saving: Math.round(naive - raw) };
}

const COLOR = {
  bg: "#0B0F1A",
  card: "#111827",
  border: "#1F2D45",
  accent: "#E8320A",
  orange: "#FF6B2B",
  teal: "#00C9A7",
  blue: "#3B82F6",
  muted: "#6B7280",
  text: "#F9FAFB",
  subtext: "#9CA3AF",
};

function Badge({ value, max, color }) {
  const pct = Math.min((value / max) * 100, 100);
  const col = pct > 70 ? "#E8320A" : pct > 40 ? "#F59E0B" : "#00C9A7";
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <div style={{ flex: 1, height: 6, borderRadius: 3, background: "#1F2D45" }}>
        <div style={{ width: `${pct}%`, height: "100%", borderRadius: 3, background: col, transition: "width 0.6s ease" }} />
      </div>
      <span style={{ fontSize: 12, color: col, fontWeight: 700, minWidth: 28 }}>{Math.round(pct)}%</span>
    </div>
  );
}

function StatBox({ label, value, unit, color = COLOR.teal, sub }) {
  return (
    <div style={{ background: COLOR.card, border: `1px solid ${COLOR.border}`, borderRadius: 12, padding: "16px 20px", flex: 1 }}>
      <div style={{ fontSize: 11, color: COLOR.muted, textTransform: "uppercase", letterSpacing: 1.5, marginBottom: 6 }}>{label}</div>
      <div style={{ fontSize: 32, fontWeight: 800, color, fontFamily: "Georgia, serif", lineHeight: 1 }}>
        {value}<span style={{ fontSize: 14, fontWeight: 400, color: COLOR.subtext, marginLeft: 4 }}>{unit}</span>
      </div>
      {sub && <div style={{ fontSize: 11, color: COLOR.muted, marginTop: 4 }}>{sub}</div>}
    </div>
  );
}

function KitchenLoadChart({ hour }) {
  const W = 340, H = 80;
  const points = LOAD_CURVE.map((v, i) => `${(i / 23) * W},${H - (v / 100) * H}`).join(" ");
  return (
    <svg width={W} height={H} style={{ display: "block" }}>
      <defs>
        <linearGradient id="lg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#E8320A" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#E8320A" stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={`0,${H} ${points} ${W},${H}`} fill="url(#lg)" />
      <polyline points={points} fill="none" stroke="#E8320A" strokeWidth="2" strokeLinejoin="round" />
      <line x1={(hour / 23) * W} y1={0} x2={(hour / 23) * W} y2={H} stroke="#F59E0B" strokeWidth="2" strokeDasharray="4,3" />
      <circle cx={(hour / 23) * W} cy={H - (LOAD_CURVE[hour] / 100) * H} r={5} fill="#F59E0B" />
    </svg>
  );
}

function SignalMeter({ label, value, icon }) {
  const pct = value * 100;
  const col = pct > 70 ? "#00C9A7" : pct > 40 ? "#F59E0B" : "#E8320A";
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
      <div style={{ fontSize: 18 }}>{icon}</div>
      <svg width={56} height={56} viewBox="0 0 56 56">
        <circle cx={28} cy={28} r={22} fill="none" stroke="#1F2D45" strokeWidth={5} />
        <circle cx={28} cy={28} r={22} fill="none" stroke={col} strokeWidth={5}
          strokeDasharray={`${pct * 1.382} 138.2`}
          strokeDashoffset={34.55} strokeLinecap="round"
          style={{ transition: "stroke-dasharray 0.8s ease" }} />
        <text x={28} y={33} textAnchor="middle" fontSize={12} fontWeight={800} fill={col}>{Math.round(pct)}%</text>
      </svg>
      <div style={{ fontSize: 10, color: COLOR.muted, textAlign: "center", maxWidth: 60 }}>{label}</div>
    </div>
  );
}

export default function App() {
  const [merchantIdx, setMerchantIdx] = useState(0);
  const [hour, setHour] = useState(19);
  const [riderWait, setRiderWait] = useState(7);
  const [googleBusy, setGoogleBusy] = useState(75);
  const [activeOrders, setActiveOrders] = useState(8);
  const [animKey, setAnimKey] = useState(0);

  const merchant = MERCHANTS[merchantIdx];
  const kpt = computeKPT(merchant, hour, riderWait, googleBusy, activeOrders);

  useEffect(() => { setAnimKey(k => k + 1); }, [merchantIdx, hour]);

  const credColor = merchant.credibility > 0.7 ? "#00C9A7" : merchant.credibility > 0.45 ? "#F59E0B" : "#E8320A";

  return (
    <div style={{ background: COLOR.bg, minHeight: "100vh", fontFamily: "'Trebuchet MS', sans-serif", color: COLOR.text, padding: "28px 32px" }}>
      
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 28 }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: "#E8320A", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>🍽️</div>
            <div>
              <div style={{ fontSize: 20, fontWeight: 800, letterSpacing: 0.5 }}>KPT Intelligence Dashboard</div>
              <div style={{ fontSize: 12, color: COLOR.muted }}>Kitchen Prep Time · Multi-Signal Prediction Engine · Zomathon 2025</div>
            </div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <div style={{ background: "#00C9A720", border: "1px solid #00C9A740", borderRadius: 20, padding: "4px 14px", fontSize: 12, color: "#00C9A7" }}>● Live Simulation</div>
          <div style={{ background: COLOR.card, border: `1px solid ${COLOR.border}`, borderRadius: 20, padding: "4px 14px", fontSize: 12, color: COLOR.subtext }}>Mumbai, IN</div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "260px 1fr", gap: 20 }}>
        
        {/* LEFT PANEL */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

          {/* Merchant Selector */}
          <div style={{ background: COLOR.card, border: `1px solid ${COLOR.border}`, borderRadius: 14, padding: 16 }}>
            <div style={{ fontSize: 11, color: COLOR.muted, textTransform: "uppercase", letterSpacing: 1.2, marginBottom: 10 }}>Select Merchant</div>
            {MERCHANTS.map((m, i) => {
              const col = m.credibility > 0.7 ? "#00C9A7" : m.credibility > 0.45 ? "#F59E0B" : "#E8320A";
              return (
                <div key={m.id} onClick={() => setMerchantIdx(i)}
                  style={{ padding: "10px 12px", borderRadius: 10, cursor: "pointer", marginBottom: 4,
                    background: i === merchantIdx ? "#1F2D45" : "transparent",
                    border: `1px solid ${i === merchantIdx ? COLOR.blue : "transparent"}`,
                    transition: "all 0.2s" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600 }}>{m.name}</div>
                      <div style={{ fontSize: 11, color: COLOR.muted }}>{m.cuisine}</div>
                    </div>
                    <div style={{ fontSize: 11, color: col, fontWeight: 700, background: col + "20", padding: "2px 8px", borderRadius: 10 }}>
                      {Math.round(m.credibility * 100)}%
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Controls */}
          <div style={{ background: COLOR.card, border: `1px solid ${COLOR.border}`, borderRadius: 14, padding: 16 }}>
            <div style={{ fontSize: 11, color: COLOR.muted, textTransform: "uppercase", letterSpacing: 1.2, marginBottom: 12 }}>Simulation Controls</div>

            {[
              { label: "Time of Day", value: hour, set: setHour, min: 0, max: 23, display: HOUR_LABELS[hour], unit: "" },
              { label: "Avg Rider Wait (min)", value: riderWait, set: setRiderWait, min: 0, max: 20, display: riderWait, unit: "min" },
              { label: "Google Busyness", value: googleBusy, set: setGoogleBusy, min: 0, max: 100, display: googleBusy, unit: "%" },
              { label: "Active Zomato Orders", value: activeOrders, set: setActiveOrders, min: 0, max: 30, display: activeOrders, unit: "" },
            ].map(ctrl => (
              <div key={ctrl.label} style={{ marginBottom: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                  <span style={{ fontSize: 11, color: COLOR.subtext }}>{ctrl.label}</span>
                  <span style={{ fontSize: 11, color: COLOR.teal, fontWeight: 700 }}>{ctrl.display}{ctrl.unit}</span>
                </div>
                <input type="range" min={ctrl.min} max={ctrl.max} value={ctrl.value}
                  onChange={e => ctrl.set(Number(e.target.value))}
                  style={{ width: "100%", accentColor: "#E8320A", cursor: "pointer" }} />
              </div>
            ))}
          </div>
        </div>

        {/* RIGHT PANEL */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

          {/* KPT Result Banner */}
          <div style={{ background: `linear-gradient(135deg, #111827 0%, #1a2234 100%)`, border: `1px solid ${COLOR.border}`, borderRadius: 14, padding: "20px 24px" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div>
                <div style={{ fontSize: 12, color: COLOR.muted, textTransform: "uppercase", letterSpacing: 1.5 }}>
                  {merchant.name} · {merchant.cuisine} · {HOUR_LABELS[hour]}
                </div>
                <div style={{ display: "flex", alignItems: "baseline", gap: 16, marginTop: 8 }}>
                  <div>
                    <div style={{ fontSize: 11, color: COLOR.muted, marginBottom: 2 }}>Predicted KPT</div>
                    <div key={animKey} style={{ fontSize: 56, fontWeight: 900, color: COLOR.teal, fontFamily: "Georgia, serif", lineHeight: 1, animation: "pop 0.4s ease" }}>
                      {kpt.predicted}<span style={{ fontSize: 18, color: COLOR.muted, marginLeft: 4 }}>min</span>
                    </div>
                  </div>
                  <div style={{ paddingBottom: 8 }}>
                    <div style={{ fontSize: 11, color: COLOR.muted, marginBottom: 2 }}>Naive (FOR-only)</div>
                    <div style={{ fontSize: 36, fontWeight: 700, color: COLOR.muted, fontFamily: "Georgia, serif", textDecoration: "line-through" }}>
                      {kpt.naive}min
                    </div>
                  </div>
                </div>
              </div>
              <div style={{ textAlign: "center" }}>
                <div style={{ fontSize: 11, color: COLOR.muted, marginBottom: 4 }}>Time Saved</div>
                <div style={{ fontSize: 42, fontWeight: 900, color: "#F59E0B", fontFamily: "Georgia, serif" }}>
                  {Math.max(0, kpt.saving)}
                </div>
                <div style={{ fontSize: 13, color: COLOR.muted }}>min saved per order</div>
                <div style={{ marginTop: 8, background: "#F59E0B20", border: "1px solid #F59E0B40", borderRadius: 8, padding: "4px 12px", fontSize: 11, color: "#F59E0B" }}>
                  {getTimeOfDay(hour) === "offpeak" ? "🟢 Off-Peak" : getTimeOfDay(hour) === "lunch" ? "🔴 Lunch Rush" : "🔴 Dinner Rush"}
                </div>
              </div>
            </div>
          </div>

          {/* Stat Row */}
          <div style={{ display: "flex", gap: 12 }}>
            <StatBox label="FOR Credibility Score" value={Math.round(merchant.credibility * 100)} unit="/ 100"
              color={credColor} sub={`Bias correction: +${Math.round((1 - merchant.credibility) * 4)} min applied`} />
            <StatBox label="Kitchen Load Index" value={LOAD_CURVE[hour]} unit="/ 100" color={COLOR.orange} sub={`Google Busy: ${googleBusy}% · Orders: ${activeOrders}`} />
            <StatBox label="Avg Rider Wait" value={riderWait} unit="min" color={COLOR.blue} sub="Historical rolling avg (last 20 orders)" />
          </div>

          {/* Signals + Chart row */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>

            {/* Signal Meters */}
            <div style={{ background: COLOR.card, border: `1px solid ${COLOR.border}`, borderRadius: 14, padding: 16 }}>
              <div style={{ fontSize: 11, color: COLOR.muted, textTransform: "uppercase", letterSpacing: 1.2, marginBottom: 16 }}>Signal Quality</div>
              <div style={{ display: "flex", justifyContent: "space-around" }}>
                <SignalMeter label="FOR Credibility" value={merchant.credibility} icon="🏪" />
                <SignalMeter label="Google Busy" value={googleBusy / 100} icon="📍" />
                <SignalMeter label="Rider History" value={1 - Math.min(riderWait / 20, 1)} icon="🏍️" />
                <SignalMeter label="Order Load" value={1 - Math.min(activeOrders / 30, 1)} icon="📦" />
              </div>
            </div>

            {/* Kitchen Load Chart */}
            <div style={{ background: COLOR.card, border: `1px solid ${COLOR.border}`, borderRadius: 14, padding: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                <div style={{ fontSize: 11, color: COLOR.muted, textTransform: "uppercase", letterSpacing: 1.2 }}>Kitchen Load (24h)</div>
                <div style={{ fontSize: 11, color: "#F59E0B" }}>▲ Now: {LOAD_CURVE[hour]}%</div>
              </div>
              <KitchenLoadChart hour={hour} />
              <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4 }}>
                <span style={{ fontSize: 10, color: COLOR.muted }}>12AM</span>
                <span style={{ fontSize: 10, color: COLOR.muted }}>6AM</span>
                <span style={{ fontSize: 10, color: COLOR.muted }}>12PM</span>
                <span style={{ fontSize: 10, color: COLOR.muted }}>6PM</span>
                <span style={{ fontSize: 10, color: COLOR.muted }}>11PM</span>
              </div>
            </div>
          </div>

          {/* Merchant KPT Table */}
          <div style={{ background: COLOR.card, border: `1px solid ${COLOR.border}`, borderRadius: 14, padding: 16 }}>
            <div style={{ fontSize: 11, color: COLOR.muted, textTransform: "uppercase", letterSpacing: 1.2, marginBottom: 12 }}>All Merchants · FOR Reliability Analysis</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 80px 100px 100px 120px", gap: 0 }}>
              {["Merchant", "Cuisine", "Credibility", "Naive KPT", "Bias-Adj KPT"].map(h => (
                <div key={h} style={{ fontSize: 10, color: COLOR.muted, textTransform: "uppercase", letterSpacing: 1, padding: "6px 0", borderBottom: `1px solid ${COLOR.border}` }}>{h}</div>
              ))}
              {MERCHANTS.map((m, i) => {
                const col = m.credibility > 0.7 ? "#00C9A7" : m.credibility > 0.45 ? "#F59E0B" : "#E8320A";
                const adj = Math.round(m.avgKPT + (1 - m.credibility) * 4);
                return [
                  <div key={`n${i}`} style={{ padding: "10px 0", borderBottom: `1px solid ${COLOR.border}20`, fontSize: 13, fontWeight: i === merchantIdx ? 700 : 400, color: i === merchantIdx ? COLOR.teal : COLOR.text }}>{m.name}</div>,
                  <div key={`c${i}`} style={{ padding: "10px 0", borderBottom: `1px solid ${COLOR.border}20`, fontSize: 12, color: COLOR.muted }}>{m.cuisine}</div>,
                  <div key={`cr${i}`} style={{ padding: "10px 0", borderBottom: `1px solid ${COLOR.border}20` }}>
                    <Badge value={m.credibility * 100} max={100} />
                  </div>,
                  <div key={`nk${i}`} style={{ padding: "10px 0", borderBottom: `1px solid ${COLOR.border}20`, fontSize: 13, color: COLOR.muted }}>{m.avgKPT} min</div>,
                  <div key={`ak${i}`} style={{ padding: "10px 0", borderBottom: `1px solid ${COLOR.border}20`, fontSize: 13, color: col, fontWeight: 700 }}>{adj} min</div>,
                ];
              })}
            </div>
          </div>

        </div>
      </div>

      <style>{`
        @keyframes pop { 0% { transform: scale(0.85); opacity: 0.5 } 60% { transform: scale(1.05) } 100% { transform: scale(1); opacity: 1 } }
        input[type=range] { height: 4px; border-radius: 2px; }
      `}</style>
    </div>
  );
}
