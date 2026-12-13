// pricesCents sorted ascending -> indexes [i, j], i < j, of two items that sum to budgetCents; else null.
export function pairForBudget(pricesCents: number[], budgetCents: number): [number, number] | null {
  let left = 0;
  let right = pricesCents.length - 1;

  while(left < right) {
    const sum = pricesCents[left] + pricesCents[right];
    if(sum === budgetCents)
        return [left, right];
    else if(sum < budgetCents)
        left++;
    else
        right--;
  }
  return null;
}