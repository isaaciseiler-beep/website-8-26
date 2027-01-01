/** Every government is one square, about where it is. The territories are the last row. */
export const ROWS = [
  "Alaska,,,,,,,,,,Maine",
  ",,,,,Wisconsin,,,,Vermont,New Hampshire",
  "Washington,Idaho,Montana,North Dakota,Minnesota,Illinois,Michigan,,New York,Rhode Island,Massachusetts",
  "Oregon,Nevada,Wyoming,South Dakota,Iowa,Indiana,Ohio,Pennsylvania,New Jersey,Connecticut,",
  "California,Utah,Colorado,Nebraska,Missouri,Kentucky,West Virginia,Virginia,Maryland,Delaware,",
  ",Arizona,New Mexico,Kansas,Arkansas,Tennessee,North Carolina,South Carolina,District of Columbia,,",
  ",,,Oklahoma,Louisiana,Mississippi,Alabama,Georgia,,,",
  "Hawaii,,,Texas,,,,,Florida,,",
  "Guam,American Samoa,Northern Mariana Islands,,,,,,,Puerto Rico,Virgin Islands",
].map(row => row.split(","));
