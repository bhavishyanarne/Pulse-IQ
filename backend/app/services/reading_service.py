from datetime import datetime, timezone
from app.database.mongo import readings_collection
from app.services.readiness_service import calculate_readiness

SEED_READINGS = [
    {"id":"r-2026-12-07","date":"2026-12-07","hrvMs":78,"restingHr":49,"sleepHours":7.9,"remPct":24,"deepPct":21,"strain":11.4,"readinessPct":89,"cognitiveLoad":"Low","status":"Optimal","notes":"Morning baseline steady after zone-2 aerobic session."},
    {"id":"r-2026-12-06","date":"2026-12-06","hrvMs":74,"restingHr":50,"sleepHours":7.6,"remPct":23,"deepPct":20,"strain":13.8,"readinessPct":85,"cognitiveLoad":"Moderate","status":"Optimal","notes":"Threshold intervals tolerated well; rapid HR recovery."},
    {"id":"r-2026-12-05","date":"2026-12-05","hrvMs":63,"restingHr":54,"sleepHours":6.5,"remPct":19,"deepPct":16,"strain":16.2,"readinessPct":68,"cognitiveLoad":"High","status":"Balanced","notes":"Late flight arrival reduced slow-wave sleep window."},
    {"id":"r-2026-12-04","date":"2026-12-04","hrvMs":56,"restingHr":57,"sleepHours":6.1,"remPct":17,"deepPct":14,"strain":17.4,"readinessPct":58,"cognitiveLoad":"High","status":"Strained","notes":"Elevated sympathetic tone following back-to-back lab sprints."},
    {"id":"r-2026-12-03","date":"2026-12-03","hrvMs":69,"restingHr":52,"sleepHours":7.3,"remPct":22,"deepPct":19,"strain":12.1,"readinessPct":79,"cognitiveLoad":"Moderate","status":"Balanced","notes":"Consistent morning vagal rebound."},
    {"id":"r-2026-12-02","date":"2026-12-02","hrvMs":82,"restingHr":48,"sleepHours":8.3,"remPct":26,"deepPct":23,"strain":9.2,"readinessPct":93,"cognitiveLoad":"Low","status":"Optimal","notes":"Full parasympathetic recovery day."},
    {"id":"r-2026-12-01","date":"2026-12-01","hrvMs":76,"restingHr":50,"sleepHours":7.8,"remPct":24,"deepPct":20,"strain":11.9,"readinessPct":87,"cognitiveLoad":"Low","status":"Optimal","notes":"Steady cadence; zero orthostatic drift."},
    {"id":"r-2026-11-30","date":"2026-11-30","hrvMs":71,"restingHr":51,"sleepHours":7.4,"remPct":21,"deepPct":19,"strain":14.0,"readinessPct":82,"cognitiveLoad":"Moderate","status":"Optimal","notes":"Tempo run completed within target cardiac ceiling."},
    {"id":"r-2026-11-29","date":"2026-11-29","hrvMs":64,"restingHr":53,"sleepHours":6.8,"remPct":20,"deepPct":17,"strain":15.1,"readinessPct":73,"cognitiveLoad":"Moderate","status":"Balanced","notes":"Moderate cumulative load across week."},
    {"id":"r-2026-11-28","date":"2026-11-28","hrvMs":59,"restingHr":56,"sleepHours":6.3,"remPct":18,"deepPct":15,"strain":16.9,"readinessPct":62,"cognitiveLoad":"High","status":"Strained","notes":"Prioritize early sleep window and hydration."},
    {"id":"r-2026-11-27","date":"2026-11-27","hrvMs":73,"restingHr":51,"sleepHours":7.5,"remPct":22,"deepPct":20,"strain":10.6,"readinessPct":84,"cognitiveLoad":"Low","status":"Optimal","notes":"Even autonomic recovery."},
    {"id":"r-2026-11-26","date":"2026-11-26","hrvMs":75,"restingHr":50,"sleepHours":7.7,"remPct":23,"deepPct":21,"strain":11.2,"readinessPct":86,"cognitiveLoad":"Low","status":"Optimal","notes":"Calm respiratory rate (13.4 br/min)."},
    {"id":"r-2026-11-25","date":"2026-11-25","hrvMs":67,"restingHr":53,"sleepHours":7.0,"remPct":20,"deepPct":18,"strain":13.4,"readinessPct":77,"cognitiveLoad":"Moderate","status":"Balanced","notes":"Light mobility and afternoon walk."},
    {"id":"r-2026-11-24","date":"2026-11-24","hrvMs":80,"restingHr":49,"sleepHours":8.1,"remPct":25,"deepPct":22,"strain":9.8,"readinessPct":91,"cognitiveLoad":"Low","status":"Optimal","notes":"Baseline calibration benchmark."},
]

def seed_readings_if_empty():
    if readings_collection.count_documents({}) == 0:
        readings_collection.insert_many(SEED_READINGS)

def get_all_readings():
    rows = readings_collection.find({}, {"_id": 0}).sort([("date", -1), ("id", -1)])
    return list(rows)

def add_reading(data):
    readiness, status = calculate_readiness(
        data.hrvMs, data.restingHr, data.sleepHours, data.strain, data.cognitiveLoad
    )
    reading = {
        "id": f"r-{data.date}-{int(datetime.now(timezone.utc).timestamp() * 1000)}",
        "date": data.date,
        "hrvMs": round(data.hrvMs),
        "restingHr": round(data.restingHr),
        "sleepHours": round(data.sleepHours, 1),
        "remPct": round(data.remPct),
        "deepPct": round(data.deepPct),
        "strain": round(data.strain, 1),
        "readinessPct": readiness,
        "cognitiveLoad": data.cognitiveLoad,
        "status": status,
        "notes": data.notes or "Manual biometric check-in recorded.",
    }
    readings_collection.insert_one(reading)
    return reading

def remove_reading(reading_id):
    result = readings_collection.delete_one({"id": reading_id})
    return result.deleted_count > 0
