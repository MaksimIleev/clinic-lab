export function commonTimes(a: string[], b: string[]): string[] {
    let common: string[] = [];
    let i = 0;
    let j = 0;

    while(a[i] && b[j]) {
        if(a[i] === b[j]) {
            common.push(a[i]);
            i++;
        } else if (a[i] < b[j]) {
            i++;
        } else {
            j++;
        }
    }

    return common;
}