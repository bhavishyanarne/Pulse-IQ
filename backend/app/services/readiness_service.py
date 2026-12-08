def calculate_readiness(hrv_ms, resting_hr, sleep_hours, strain, cognitive_load):
    """Calculate the Pulse IQ readiness score using the original app formula."""
    hrv_score = min(40, max(8, ((hrv_ms - 30) / 70) * 40))
    heart_rate_score = min(25, max(5, ((72 - resting_hr) / 28) * 25))
    sleep_score = min(25, max(5, (sleep_hours / 8.5) * 25))
    strain_penalty = max(0, (strain - 12) * 1.1)
    load_penalty = 6 if cognitive_load == "High" else 2 if cognitive_load == "Moderate" else 0

    raw_score = round(hrv_score + heart_rate_score + sleep_score + 10 - strain_penalty - load_penalty)
    readiness = min(99, max(25, raw_score))

    if readiness >= 80:
        status = "Optimal"
    elif readiness < 65:
        status = "Strained"
    else:
        status = "Balanced"
    return readiness, status
