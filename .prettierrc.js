/**
 * @see https://prettier.io/docs/configuration
 * @type {import("prettier").Config}
 */
const config = {
  arrowParens: 'avoid',
  embeddedLanguageFormatting: 'off', // I don't like how prettier formats my CSS inside of styled components
  'max-len': ['warn', { code: 100 }],
  objectWrap: 'preserve',
  semi: true,
  singleQuote: true,
  tabWidth: 2,
  trailingComma: 'es5',
};

export default config;
