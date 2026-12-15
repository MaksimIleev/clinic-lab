/**
 *  1st - 2,1,5 = all added - 8
 *  2nd - 1,5,1 = 8 + 1 (new) - 2 (left) = 7
 *  3rd - 5,1,3 = 7 + 3 (new) - 1 (left) = 9
 *
 * e.g busiestWindow([2, 1, 5, 1, 3], 3)  ->  9
 */
export function busiestWindow(visitsPerHour: number[], k: number): number {
    if (visitsPerHour.length < k) return 0;
    let total: number = visitsPerHour.slice(0, k).reduce((total, prev) => total + prev, 0);
    let best = total;
    for(let i = k; i < visitsPerHour.length; i++) {
        total = total + visitsPerHour[i] - visitsPerHour[i - k]
        if (total > best)
            best = total;
    }
    return best;
}