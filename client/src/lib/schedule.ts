export type Slot = { doctor: string; startsAt: string };

export function mergeSchedules(a: Slot[], b: Slot[]): Slot[] {
    let merged: Slot[] = [];
    let i = 0;
    let j = 0;

    while(a[i] && b[j]) {
        if (a[i].startsAt <= b[j].startsAt) {
          merged.push(a[i]);
          i++;
        } else {
          merged.push(b[j]);
          j++;
        }
    }
    merged.push(...a.slice(i));
    merged.push(...b.slice(j))
    return merged;
}