import type { GroundedClaimParsed } from './grounded-claim.schema';
import type { EditorialDecisionParsed } from './editorial-decision.schema';

const DECISIVE_CAUSAL_PATTERN =
  /\b(por causa de|venceu por|foi decisiv[oa]|foi determinante|graças a|o motivo (foi|é)|decidiu a corrida|garantiu a vitória)\b/i;

const HEDGE_PATTERN =
  /\b(uma das leituras|uma leitura possível|isso sugere|pode indicar|pode ter|ajuda a explicar|pesou na disputa|foi parte da equação|hipótese|análise|possivelmente|talvez|aparenta|indícios de|por que|como .+ pode|será que)\b/i;

const SPECIFIC_VISUAL_PATTERN =
  /\b(pódio|podium|vitória|vencedor|winner|celebrando|levantando o troféu|bandeira quadriculada|carro da (mercedes|ferrari|red bull|mclaren|aston|alpine|williams|haas|sauber|rb))\b/i;

export function assertFactGroundedDecision(decision: EditorialDecisionParsed): void {
  const supported = decision.groundedClaims.filter((c) => c.supportLevel !== 'UNSUPPORTED');
  if (supported.length === 0) {
    throw new Error(
      'EditorialDecision must include at least one EXPLICIT or INFERRED grounded claim',
    );
  }

  const unsupportedOnlyAngles = decision.alternativeAngles.filter(
    (angle) =>
      angle.selected &&
      decision.groundedClaims.some(
        (claim) =>
          claim.supportLevel === 'UNSUPPORTED' &&
          claim.claim.toLowerCase().includes(angle.angle.toLowerCase().slice(0, 20)),
      ) &&
      supported.length === 0,
  );

  if (unsupportedOnlyAngles.length > 0) {
    throw new Error('Selected angle cannot depend only on UNSUPPORTED claims');
  }

  if (
    decision.editorialRiskLevel === 'high' &&
    decision.factConfidence < 0.4 &&
    supported.filter((c) => c.supportLevel === 'EXPLICIT').length === 0
  ) {
    throw new Error(
      'High editorial risk requires stronger explicit factual support or higher factConfidence',
    );
  }
}

export function assertSlideLanguageMatchesSupport(
  body: string,
  primarySupportLevel: 'EXPLICIT' | 'INFERRED' | 'CONCEPTUAL',
): void {
  if (primarySupportLevel === 'EXPLICIT' || primarySupportLevel === 'CONCEPTUAL') return;

  if (DECISIVE_CAUSAL_PATTERN.test(body) && !HEDGE_PATTERN.test(body)) {
    throw new Error(
      'INFERRED slide uses decisive causal language without hedging — use analysis phrasing',
    );
  }
}

export interface MediaAssetRef {
  id: string;
  fileName: string;
  alt?: string | null;
  localPath: string;
  sourceUrl: string;
}

export type VisualApproach =
  | 'VERIFIED_MEDIA'
  | 'PRESENTER_EXPLAINER'
  | 'INFOGRAPHIC'
  | 'ABSTRACT_CONCEPT'
  | 'EDITORIAL_TEXT';

export interface ArtDirectionGroundingInput {
  slideIndex: number;
  shotType: string;
  subject: string;
  expression?: string;
  background: string;
  referenceImageRequired: boolean;
  referenceImageHint?: string;
  imagePrompt: string;
  visualApproach?: VisualApproach;
}

export function enforceArtDirectionGrounding<T extends ArtDirectionGroundingInput>(
  direction: T,
  mediaAssets: MediaAssetRef[],
  presenterName = 'Maya',
): T {
  const hasVerifiedMedia = mediaAssets.length > 0;
  const needsSpecificVisual =
    direction.referenceImageRequired ||
    direction.visualApproach === 'VERIFIED_MEDIA' ||
    SPECIFIC_VISUAL_PATTERN.test(
      `${direction.subject} ${direction.background} ${direction.imagePrompt} ${direction.referenceImageHint ?? ''}`,
    );

  if (!hasVerifiedMedia && needsSpecificVisual) {
    return {
      ...direction,
      visualApproach: 'PRESENTER_EXPLAINER',
      referenceImageRequired: false,
      referenceImageHint: undefined,
      shotType: 'Presenter explainer',
      subject: `${presenterName} explicando o conceito editorial`,
      expression: 'didática, confiante, acolhedora',
      background: 'estúdio Box Aberto, visual limpo, sem evento específico',
      imagePrompt: `Ilustração editorial: ${presenterName}, apresentadora, explicando um conceito de F1 em estúdio. Sem piloto real, sem carro de equipe específica, sem pódio ou momento de corrida. Estilo infográfico limpo, cores da marca.`,
    };
  }

  return {
    ...direction,
    visualApproach: direction.visualApproach ?? (hasVerifiedMedia ? 'VERIFIED_MEDIA' : 'ABSTRACT_CONCEPT'),
    referenceImageRequired: hasVerifiedMedia ? direction.referenceImageRequired : false,
    referenceImageHint: hasVerifiedMedia ? direction.referenceImageHint : undefined,
  };
}

export function computeFactConfidence(claims: GroundedClaimParsed[]): number {
  if (claims.length === 0) return 0;
  const weights = { EXPLICIT: 1, INFERRED: 0.55, UNSUPPORTED: 0 };
  const total = claims.reduce((sum, claim) => sum + weights[claim.supportLevel] * claim.confidence, 0);
  return Math.min(1, total / claims.length);
}
