// Aggregates the multiple-choice self-check bank, keyed by lesson id.
// Each entry's first choice is correct; scripts/build-lessons.js rotates it.
const modules = [
  require('./module-00'),
  require('./module-01'),
  require('./module-02'),
  require('./module-03'),
  require('./module-04'),
  require('./module-05'),
  require('./module-06'),
  require('./module-07'),
  require('./module-08'),
  require('./module-09'),
  require('./module-10'),
  require('./module-11'),
  require('./module-12')
];

module.exports = Object.assign({}, ...modules);
