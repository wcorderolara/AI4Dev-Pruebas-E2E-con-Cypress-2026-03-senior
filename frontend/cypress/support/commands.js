Cypress.Commands.add('byCy', (id) => cy.get(`[data-cy="${id}"]`));

// Threshold > react-beautiful-dnd's 5px pointer-sensor sloppy-click distance.
const RBD_LIFT_DELTA_PX = 10;

const centerOf = ($el) => {
  const r = $el[0].getBoundingClientRect();
  return {
    x: Math.round(r.left + r.width / 2),
    y: Math.round(r.top + r.height / 2),
  };
};

// Deterministic synchronization for react-beautiful-dnd's RAF-gated lift.
// RBD schedules the PENDING -> DRAGGING transition inside a requestAnimationFrame
// after the threshold-breaking mousemove. Waiting one real animation frame from
// the app window is deterministic and not a fixed-time wait.
const nextAnimationFrame = () =>
  cy.window({ log: false }).then(
    (win) => new Cypress.Promise((resolve) => win.requestAnimationFrame(() => resolve()))
  );

Cypress.Commands.add('rbdDrag', { prevSubject: 'element' }, (subject, targetSelector) => {
  cy.wrap(subject).then(($source) => {
    const { x, y } = centerOf($source);

    cy.wrap($source)
      .trigger('mousedown', { button: 0, buttons: 1, clientX: x, clientY: y, force: true })
      .trigger('mousemove', { button: 0, buttons: 1, clientX: x + RBD_LIFT_DELTA_PX, clientY: y, force: true });
  });

  nextAnimationFrame();

  cy.get(targetSelector).then(($target) => {
    const { x, y } = centerOf($target);

    cy.wrap($target)
      .trigger('mousemove', { button: 0, buttons: 1, clientX: x, clientY: y, force: true });
  });

  nextAnimationFrame();

  cy.get(targetSelector).then(($target) => {
    const { x, y } = centerOf($target);

    cy.wrap($target)
      .trigger('mouseup', { button: 0, clientX: x, clientY: y, force: true });
  });
});
