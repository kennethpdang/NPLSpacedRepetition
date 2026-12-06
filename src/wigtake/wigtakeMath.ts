// "What's it going to take?": from the lostness of an area to the work needed to reach 2% and 10%.

export const UNREACHED_THRESHOLD = 0.02;
export const TIPPING_POINT = 0.1;
const WEEKS_PER_YEAR = 52;

export interface WigtakeInputs {
    population: number;
    believerPercent: number;
    disciplesSharing: number;
    sharesPerDisciplePerWeek: number;
    sharesPerNewBeliever: number;
    targetYears: number;
    believersPerChurch: number;
}

export interface GoalOutcome {
    goalShare: number;
    believersAtGoal: number;
    newBelieversNeeded: number;
    gospelSharesNeeded: number;
    yearsAtTodaysPace: number;
    disciplesNeededForTarget: number;
    churchesAtGoal: number;
}

export interface WigtakeOutcome {
    believersNow: number;
    lostPeople: number;
    lostPercent: number;
    gospelSharesPerYearNow: number;
    twoPercentGoal: GoalOutcome;
    tenPercentGoal: GoalOutcome;
}

export function createDefaultInputs(): WigtakeInputs {
    return {
        population: 500000,
        believerPercent: 1,
        disciplesSharing: 20,
        sharesPerDisciplePerWeek: 2,
        sharesPerNewBeliever: 10,
        targetYears: 10,
        believersPerChurch: 20,
    };
}

function calculateGoal(inputs: WigtakeInputs, believersNow: number, gospelSharesPerYearNow: number, goalShare: number): GoalOutcome {
    const believersAtGoal = Math.round(inputs.population * goalShare);
    const newBelieversNeeded = Math.max(0, believersAtGoal - believersNow);
    const gospelSharesNeeded = newBelieversNeeded * inputs.sharesPerNewBeliever;
    const yearsAtTodaysPace = gospelSharesPerYearNow > 0 ? gospelSharesNeeded / gospelSharesPerYearNow : Number.POSITIVE_INFINITY;
    const sharesPerDisciplePerTarget = inputs.sharesPerDisciplePerWeek * WEEKS_PER_YEAR * inputs.targetYears;
    const disciplesNeededForTarget = sharesPerDisciplePerTarget > 0 ? Math.ceil(gospelSharesNeeded / sharesPerDisciplePerTarget) : 0;
    const churchesAtGoal = inputs.believersPerChurch > 0 ? Math.ceil(believersAtGoal / inputs.believersPerChurch) : 0;
    return {
        goalShare: goalShare,
        believersAtGoal: believersAtGoal,
        newBelieversNeeded: newBelieversNeeded,
        gospelSharesNeeded: gospelSharesNeeded,
        yearsAtTodaysPace: yearsAtTodaysPace,
        disciplesNeededForTarget: disciplesNeededForTarget,
        churchesAtGoal: churchesAtGoal,
    };
}

export function calculateWigtake(inputs: WigtakeInputs): WigtakeOutcome {
    const believersNow = Math.round(inputs.population * (inputs.believerPercent / 100));
    const lostPeople = Math.max(0, inputs.population - believersNow);
    const gospelSharesPerYearNow = inputs.disciplesSharing * inputs.sharesPerDisciplePerWeek * WEEKS_PER_YEAR;
    return {
        believersNow: believersNow,
        lostPeople: lostPeople,
        lostPercent: inputs.population > 0 ? (lostPeople / inputs.population) * 100 : 0,
        gospelSharesPerYearNow: gospelSharesPerYearNow,
        twoPercentGoal: calculateGoal(inputs, believersNow, gospelSharesPerYearNow, UNREACHED_THRESHOLD),
        tenPercentGoal: calculateGoal(inputs, believersNow, gospelSharesPerYearNow, TIPPING_POINT),
    };
}
