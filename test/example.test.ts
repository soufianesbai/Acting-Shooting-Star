// import * as F from "../src/example";
import * as F from '#src/example.js';

test('factorial(3) to equal 6', () => {
  expect(F.factorial(3)).toBe(6);
});
