import type { DayForecast } from "../scheduling/reviewOutlook";

interface ReviewForecastChartProps {
    forecast: DayForecast[];
}

function shortDayLabel(dayIndex: number, date: Date): string {
    if (dayIndex === 0) {
        return "Today";
    }
    return date.toLocaleDateString(undefined, { weekday: "short" });
}

function describeDay(dayIndex: number, day: DayForecast): string {
    const dateText = dayIndex === 0 ? "Today" : day.date.toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" });
    return `${dateText}: ${day.cardCount} ${day.cardCount === 1 ? "review" : "reviews"}`;
}

// One column per day, from a shared baseline. The busiest day is named in the caption,
// and every day's count is in its tooltip and accessible label.
export function ReviewForecastChart(props: ReviewForecastChartProps) {
    let largestCount = 0;
    let busiestDayIndex = 0;
    let totalCount = 0;
    for (let dayIndex = 0; dayIndex < props.forecast.length; dayIndex++) {
        const cardCount = props.forecast[dayIndex].cardCount;
        totalCount += cardCount;
        if (cardCount > largestCount) {
            largestCount = cardCount;
            busiestDayIndex = dayIndex;
        }
    }

    const columns = [];
    for (let dayIndex = 0; dayIndex < props.forecast.length; dayIndex++) {
        const day = props.forecast[dayIndex];
        const heightPercent = largestCount === 0 ? 0 : Math.round((day.cardCount / largestCount) * 100);
        const description = describeDay(dayIndex, day);
        columns.push(
            <li key={dayIndex} className="forecast-day" tabIndex={0} aria-label={description}>
                <span className="forecast-plot">
                    {day.cardCount > 0 ? <span className="forecast-bar" style={{ height: `${heightPercent}%` }} /> : null}
                    <span className="forecast-tip" aria-hidden="true">{description}</span>
                </span>
                <span className="forecast-label" aria-hidden="true">{shortDayLabel(dayIndex, day.date)}</span>
            </li>,
        );
    }

    let caption = "No reviews in the next 7 days. Cards come up for review after you learn them.";
    if (totalCount > 0) {
        const busiestDay = props.forecast[busiestDayIndex];
        const busiestLabel = busiestDayIndex === 0 ? "today" : busiestDay.date.toLocaleDateString(undefined, { weekday: "long" });
        caption = `${totalCount} ${totalCount === 1 ? "review" : "reviews"} in the next 7 days; the most ${busiestDayIndex === 0 ? "are" : "fall on"} ${busiestLabel} (${largestCount}).`;
    }

    return (
        <figure className="forecast">
            <ol className="forecast-chart">{columns}</ol>
            <figcaption className="forecast-caption">{caption}</figcaption>
        </figure>
    );
}
