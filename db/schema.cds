namespace ai;

using {
  cuid,
  managed
} from '@sap/cds/common';

/* =========================================================
   ROOT ANALYSIS ENTITY
========================================================= */

entity FSAnalysis : cuid, managed {

  fileName          : String(500);

  rawDocument       : LargeString;

  status            : String(50);

  overallConfidence : Decimal(5,2);

  /* =========================================
     COMPOSITIONS
  ========================================= */

  observedRequirements : Composition of many ObservedRequirements
    on observedRequirements.parent = $self;

  inferredRequirements : Composition of many InferredRequirements
    on inferredRequirements.parent = $self;

  entities : Composition of many BusinessEntities
    on entities.parent = $self;

  modules : Composition of many SAPModules
    on modules.parent = $self;

  integrations : Composition of many Integrations
    on integrations.parent = $self;

  validations : Composition of many Validations
    on validations.parent = $self;

  risks : Composition of many Risks
    on risks.parent = $self;

  missingInformation : Composition of many MissingInformation
    on missingInformation.parent = $self;
}

/* =========================================================
   OBSERVED REQUIREMENTS
========================================================= */

entity ObservedRequirements : cuid {

  parent : Association to FSAnalysis;

  requirement : LargeString;

  confidence : Decimal(5,2);

  evidence : LargeString;
}

/* =========================================================
   INFERRED REQUIREMENTS
========================================================= */

entity InferredRequirements : cuid {

  parent : Association to FSAnalysis;

  requirement : LargeString;

  confidence : Decimal(5,2);

  reason : LargeString;
}

/* =========================================================
   BUSINESS ENTITIES
========================================================= */

entity BusinessEntities : cuid {

  parent : Association to FSAnalysis;

  name : String(255);

  type : String(100);

  confidence : Decimal(5,2);

  evidence : LargeString;
}

/* =========================================================
   SAP MODULES
========================================================= */

entity SAPModules : cuid {

  parent : Association to FSAnalysis;

  name : String(255);

  confidence : Decimal(5,2);

  evidence : LargeString;
}

/* =========================================================
   INTEGRATIONS
========================================================= */

entity Integrations : cuid {

  parent : Association to FSAnalysis;

  system : String(255);

  confidence : Decimal(5,2);

  evidence : LargeString;
}

/* =========================================================
   VALIDATIONS
========================================================= */

entity Validations : cuid {

  parent : Association to FSAnalysis;

  validation : LargeString;

  confidence : Decimal(5,2);

  evidence : LargeString;
}

/* =========================================================
   RISKS
========================================================= */

entity Risks : cuid {

  parent : Association to FSAnalysis;

  risk : LargeString;

  severity : String(50);

  confidence : Decimal(5,2);

  reason : LargeString;
}

/* =========================================================
   MISSING INFORMATION
========================================================= */

entity MissingInformation : cuid {

  parent : Association to FSAnalysis;

  item : LargeString;

  confidence : Decimal(5,2);

  reason : LargeString;
}