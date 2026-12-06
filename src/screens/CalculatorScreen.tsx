import { useState } from "react";
import { calculateWigtake, createDefaultInputs, type GoalOutcome, type WigtakeInputs } from "../wigtake/wigtakeMath";

interface InputField {
    key: keyof WigtakeInputs;
    label: string;
    step: number;
}

const INPUT_FIELDS: InputField[] = [
    { key: "population", label: "People in the area", step: 1000 },
    { key: "believerPercent", label: "Believers now (% evangelical)", step: 0.1 },
    { key: "disciplesSharing", label: "Disciples sharing the gospel now", step: 1 },
    { key: "sharesPerDisciplePerWeek", label: "Gospel shares per disciple per week", step: 1 },
    { key: "sharesPerNewBeliever", label: "Gospel shares for one new believer (1 in …)", step: 1 },
    { key: "targetYears", label: "Years to reach the goal", step: 1 },
    { key: "believersPerChurch", label: "Believers per simple church", step: 1 },
];

function formatNumber(value: number): string {
    if (!Number.isFinite(value)) {
        return "never";
    }
    return Math.round(value).toLocaleString();
}

function formatYears(value: number): string {
    if (!Number.isFinite(value)) {
        return "never (no one is sharing yet)";
    }
    if (value < 1) {
        return "less than a year";
    }
    return `${formatNumber(value)} years`;
}

interface GoalCardProps {
    title: string;
    goal: GoalOutcome;
    targetYears: number;
}

function GoalCard(props: GoalCardProps) {
    return (
        <div className="goal-card">
            <h3>{props.title}</h3>
            <dl>
                <dt>Believers at this goal</dt>
                <dd>{formatNumber(props.goal.believersAtGoal)}</dd>
                <dt>New believers needed</dt>
                <dd>{formatNumber(props.goal.newBelieversNeeded)}</dd>
                <dt>Gospel shares needed</dt>
                <dd>{formatNumber(props.goal.gospelSharesNeeded)}</dd>
                <dt>Time at today's pace</dt>
                <dd>{formatYears(props.goal.yearsAtTodaysPace)}</dd>
                <dt>Disciples sharing to do it in {props.targetYears} years</dt>
                <dd>{formatNumber(props.goal.disciplesNeededForTarget)}</dd>
                <dt>Simple churches at this goal</dt>
                <dd>{formatNumber(props.goal.churchesAtGoal)}</dd>
            </dl>
        </div>
    );
}

// Brutal Facts and WIGTake: the numbers to walk someone through, top to bottom.
export function CalculatorScreen() {
    const [inputs, setInputs] = useState<WigtakeInputs>(createDefaultInputs);
    const outcome = calculateWigtake(inputs);

    const inputElements = [];
    for (let fieldIndex = 0; fieldIndex < INPUT_FIELDS.length; fieldIndex++) {
        const field = INPUT_FIELDS[fieldIndex];
        inputElements.push(
            <label key={field.key} className="setting">
                <span>{field.label}</span>
                <input
                    type="number"
                    min={0}
                    step={field.step}
                    value={inputs[field.key]}
                    onChange={(changeEvent) => {
                        const parsedValue = Number.parseFloat(changeEvent.target.value);
                        const updatedInputs: WigtakeInputs = { ...inputs };
                        updatedInputs[field.key] = Number.isNaN(parsedValue) ? 0 : Math.max(0, parsedValue);
                        setInputs(updatedInputs);
                    }}
                />
            </label>,
        );
    }

    return (
        <div className="screen">
            <h1>Brutal Facts and WIGTake</h1>
            <p className="small-print">
                WIGTake means "What's it going to take?" Fill in an area's numbers, then walk someone through the story below, one line at a time.
                The defaults are only an example.
            </p>
            <div className="panel input-grid">{inputElements}</div>

            <div className="panel">
                <h2>How to show it to someone</h2>
                <ol className="story-list">
                    <li><strong>Population.</strong> {formatNumber(inputs.population)} people live in this area.</li>
                    <li><strong>Lostness.</strong> About {formatNumber(outcome.lostPeople)} of them ({outcome.lostPercent.toFixed(1)}%) do not follow Jesus.</li>
                    <li><strong>2% goal.</strong> Below 2% evangelical believers, a people is counted unreached. Passing 2% takes {formatNumber(outcome.twoPercentGoal.newBelieversNeeded)} more believers.</li>
                    <li><strong>10% goal.</strong> At about 10%, a belief spreads through the whole society. Reaching it takes {formatNumber(outcome.tenPercentGoal.newBelieversNeeded)} more believers.</li>
                    <li><strong>Gospel shares needed.</strong> If 1 in {formatNumber(inputs.sharesPerNewBeliever)} gospel shares leads to a new believer, that is {formatNumber(outcome.tenPercentGoal.gospelSharesNeeded)} gospel shares for 10%.</li>
                    <li><strong>Years at today's pace.</strong> {formatNumber(inputs.disciplesSharing)} disciples sharing {formatNumber(inputs.sharesPerDisciplePerWeek)} times a week make {formatNumber(outcome.gospelSharesPerYearNow)} shares a year: reaching 10% would take {formatYears(outcome.tenPercentGoal.yearsAtTodaysPace)}.</li>
                    <li><strong>What's it going to take?</strong> To reach 10% in {formatNumber(inputs.targetYears)} years, {formatNumber(outcome.tenPercentGoal.disciplesNeededForTarget)} disciples would need to share at that pace. Only disciples who make disciples, and churches that start churches, can grow that fast.</li>
                </ol>
            </div>

            <div className="goal-grid">
                <GoalCard title="2%: no longer unreached" goal={outcome.twoPercentGoal} targetYears={inputs.targetYears} />
                <GoalCard title="10%: the tipping point" goal={outcome.tenPercentGoal} targetYears={inputs.targetYears} />
            </div>
        </div>
    );
}
