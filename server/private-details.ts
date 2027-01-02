import { CONTACT_EMAIL } from "../src/lib/site.js";

/** Card numbers carry their own check digit, so other long numbers are left alone. */
const isCard = (digits: string) => [...digits].reverse().reduce((sum, digit, at) => {
  const twice = Number(digit) * (at % 2 + 1);
  return sum + (twice > 9 ? twice - 9 : twice);
}, 0) % 10 === 0;

/** Takes out what no AI company needs to answer a question: email addresses, phone numbers, card numbers and Social Security numbers.
 * Isaac's own address is public. A phone number has to be written like one, so sums and years survive. */
export const withoutPrivateDetails = (text: string) => text
  .replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, email => email.toLowerCase() === CONTACT_EMAIL.toLowerCase() ? email : "[email]")
  .replace(/(?<![\d-])\d(?:[ -]?\d){12,18}(?![\d-])/g, number => isCard(number.replace(/\D/g, "")) ? "[card number]" : number)
  .replace(/(?<![\d-])\d{3}-\d{2}-\d{4}(?![\d-])/g, "[ID number]")
  .replace(/(?<![\w+])(?:\+\d{1,3}[ .-]?(?:\(?\d{1,4}\)?[ .-]?){2,5}\d{2,4}|\(\d{3}\) ?\d{3}[ .-]?\d{4}|\d{3}([ .-])\d{3}\1\d{4})(?!\d)/g, "[phone number]");
