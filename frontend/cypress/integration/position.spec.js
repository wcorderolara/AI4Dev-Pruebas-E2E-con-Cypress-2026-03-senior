describe('Position Page', () => {
  const POSITION_ID = 1;
  const apiUrl = Cypress.env('apiUrl');

  let positionFixture;
  let stagesFixture;
  let candidatesFixture;

  before(() => {
    cy.fixture('position.json').then((data) => { positionFixture = data; });
    cy.fixture('hiring-stages.json').then((data) => { stagesFixture = data; });
    cy.fixture('candidates.json').then((data) => { candidatesFixture = data; });
  });

  beforeEach(() => {
    cy.intercept('GET', `${apiUrl}/positions/*/interviewFlow`, { fixture: 'position.json' })
      .as('getInterviewFlow');
    cy.intercept('GET', `${apiUrl}/positions/*/candidates`, { fixture: 'candidates.json' })
      .as('getCandidates');
    cy.intercept('PUT', `${apiUrl}/candidates/*`, { statusCode: 200, body: {} })
      .as('updateCandidatePhase');

    cy.visit(`/positions/${POSITION_ID}`);
    cy.wait(['@getInterviewFlow', '@getCandidates']);
  });

  it('should load the position page correctly', () => {
    cy.get('[data-cy="position-page"]').should('be.visible');

    cy.get('[data-cy="position-title"]')
      .should('be.visible')
      .and('have.text', positionFixture.interviewFlow.positionName);

    cy.get('[data-cy="hiring-stage-column"]').should('have.length', stagesFixture.length);

    stagesFixture.forEach((stage) => {
      cy.get(`[data-cy="hiring-stage-column"][data-cy-stage-id="${stage.id}"]`)
        .should('be.visible')
        .and('contain', stage.name);
    });

    cy.get('[data-cy="candidate-card"]').should('have.length', candidatesFixture.length);

    candidatesFixture.forEach((candidate) => {
      const stage = stagesFixture.find((s) => s.name === candidate.currentInterviewStep);
      expect(stage, `stage matched for ${candidate.fullName}`).to.exist;

      cy.get(`[data-cy="hiring-stage-column"][data-cy-stage-id="${stage.id}"]`)
        .find(`[data-cy="candidate-card"][data-cy-candidate-id="${candidate.candidateId}"]`)
        .should('be.visible')
        .find('[data-cy="candidate-name"]')
        .should('have.text', candidate.fullName);
    });
  });

  it('should move a candidate to another phase and update the backend', () => {
    const sourceStage = stagesFixture.find((s) => s.name === 'Technical Interview');
    const destStage = stagesFixture.find((s) => s.name === 'Manager Interview');
    const candidate = candidatesFixture.find((c) => c.fullName === 'Alan Turing');

    cy.get(`[data-cy="hiring-stage-column"][data-cy-stage-id="${sourceStage.id}"]`)
      .find(`[data-cy="candidate-card"][data-cy-candidate-id="${candidate.candidateId}"]`)
      .should('exist');

    cy.get(`[data-cy="candidate-card"][data-cy-candidate-id="${candidate.candidateId}"]`)
      .rbdDrag(`[data-cy="hiring-stage-column"][data-cy-stage-id="${destStage.id}"]`);

    cy.wait('@updateCandidatePhase').then(({ request }) => {
      expect(request.method).to.equal('PUT');
      expect(request.url).to.match(new RegExp(`/candidates/${candidate.candidateId}(?:\\?|$)`));
      expect(request.body).to.deep.include({
        applicationId: candidate.applicationId,
        currentInterviewStep: destStage.id,
      });
    });

    cy.get(`[data-cy="hiring-stage-column"][data-cy-stage-id="${destStage.id}"]`)
      .find(`[data-cy="candidate-card"][data-cy-candidate-id="${candidate.candidateId}"]`)
      .should('be.visible')
      .find('[data-cy="candidate-name"]')
      .should('have.text', candidate.fullName);

    cy.get(`[data-cy="hiring-stage-column"][data-cy-stage-id="${sourceStage.id}"]`)
      .find(`[data-cy="candidate-card"][data-cy-candidate-id="${candidate.candidateId}"]`)
      .should('not.exist');
  });
});
