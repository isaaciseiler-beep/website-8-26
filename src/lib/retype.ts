/** How one command turns into another at a prompt: back over what differs, then type the rest. What the two share never moves. */
export function retypeSteps(from: string, to: string) {
  let same = 0;
  while (same < from.length && same < to.length && from[same] === to[same]) same += 1;
  const back = from.length - same;
  const total = back + to.length - same;
  return { total, at: (step: number) => step < back ? from.slice(0, from.length - step) : to.slice(0, same + step - back) };
}
