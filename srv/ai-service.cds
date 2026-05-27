using ai from '../db/schema';

service AIService {

  entity FSAnalysis            as projection on ai.FSAnalysis;
  entity ObservedRequirements  as projection on ai.ObservedRequirements;
  entity InferredRequirements  as projection on ai.InferredRequirements;
  entity BusinessEntities      as projection on ai.BusinessEntities;
  entity SAPModules            as projection on ai.SAPModules;
  entity Integrations          as projection on ai.Integrations;
  entity Validations           as projection on ai.Validations;
  entity Risks                 as projection on ai.Risks;
  entity MissingInformation    as projection on ai.MissingInformation;

  action analyzeFS(
    documentPath : String
  ) returns String;
}