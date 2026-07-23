import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { FixtureImageProvider } from '@baos/image-gateway';
import {
  assertValidEditorialDecision,
  editorialDirectorLlmOutputSchema,
  normalizeEditorialDecision,
} from './editorial-director/schema';
import { editorialPlannerLlmOutputSchema } from './editorial-planner/schema';
import { artDirectorLlmOutputSchema, assertNoImageGeneration } from './art-director/schema';
import { createImageGeneratorAgent } from './image-generator/agent';

const sampleAlternativeAngles = [
  {
    angle: 'Estratégia de pit stop em pista quente',
    category: 'Strategy Analysis',
    description: 'Como a regra muda o trade-off tempo vs posição',
    educationalGoal: 'Entender decisão estratégica de paradas',
    selected: true,
  },
  {
    angle: 'Polêmica entre equipes',
    category: 'Drama',
    description: 'Conflito entre diretores',
    educationalGoal: 'Nenhum relevante',
    selected: false,
    rejectionReason: 'Sensacionalismo sem valor educativo',
  },
  {
    angle: 'Resumo do comunicado FIA',
    category: 'News Summary',
    description: 'Repetir o anúncio',
    educationalGoal: 'Nenhum',
    selected: false,
    rejectionReason: 'Viola princípio de não resumir notícias',
  },
  {
    angle: 'Comparação histórica de regras de pit',
    category: 'Historical Comparison',
    description: 'Como regras anteriores afetaram corridas',
    educationalGoal: 'Contexto histórico',
    selected: false,
    rejectionReason: 'Menor urgência que impacto estratégico imediato',
  },
  {
    angle: 'Engenharia do pit crew',
    category: 'Engineering',
    description: 'Tecnologia por trás da parada',
    educationalGoal: 'Mecânica do pit stop',
    selected: false,
    rejectionReason: 'Ângulo válido mas menos alinhado ao fato central',
  },
];

const sampleDirectorOutput = {
  selectedAngle: 'Estratégia de pit stop em pista quente',
  alternativeAngles: sampleAlternativeAngles,
  selectionReason:
    'O fato regulatório ganha valor quando conectado à estratégia de corrida — ensina mecanismo, não repete manchete.',
  whyNow: 'Regra entra no próximo GP',
  whyThisMatters: 'Afeta como equipes planejam corridas em climas quentes',
  educationalGoal: 'Entender trade-off pit stop vs desgaste de pneu',
  targetAudience: 'Fãs de F1 no Brasil, nível intermediário',
  technicalDepth: 'intermediate' as const,
  emotionalTone: 'curiosidade técnica',
  conflict: 'Equipes querem menos paradas, regulamento força mínimo',
  revelation: 'Equipes com pit crew mais rápido ganham vantagem desproporcional',
  keyLearning: 'Pit stop é decisão estratégica, não só troca de pneu',
  hook: 'Por que a FIA mudou a regra que ninguém está explicando direito?',
  confidence: 0.87,
  format: 'EXPLAINER' as const,
  tone: 'informal-técnico',
  persona: 'Box Aberto Instagram',
  groundedClaims: [
    {
      claim: 'Regra de pit stop muda estratégia em pistas quentes',
      sourceType: 'FACT' as const,
      sourceReference: 'FIA technical bulletin',
      confidence: 0.9,
      supportLevel: 'EXPLICIT' as const,
    },
  ],
  unsupportedClaimsRejected: [],
  editorialRiskLevel: 'low' as const,
  factConfidence: 0.87,
};

describe('editorial-director schema', () => {
  it('validates Editorial Decision output with 5+ angles', () => {
    const output = editorialDirectorLlmOutputSchema.parse(sampleDirectorOutput);
    expect(() => assertValidEditorialDecision(output)).not.toThrow();
    expect(output.alternativeAngles).toHaveLength(5);
    expect(output.selectedAngle).toBe('Estratégia de pit stop em pista quente');
  });

  it('repairs when no single selected angle', () => {
    const invalid = editorialDirectorLlmOutputSchema.parse({
      ...sampleDirectorOutput,
      alternativeAngles: sampleAlternativeAngles.map((a) => ({ ...a, selected: false })),
    });
    const normalized = normalizeEditorialDecision(invalid);
    expect(normalized.alternativeAngles.filter((a) => a.selected)).toHaveLength(1);
    expect(() => assertValidEditorialDecision(invalid)).not.toThrow();
  });

  it('repairs when selectedAngle mismatches alternativeAngles', () => {
    const invalid = editorialDirectorLlmOutputSchema.parse({
      ...sampleDirectorOutput,
      selectedAngle: 'Outro ângulo',
    });
    const normalized = normalizeEditorialDecision(invalid);
    expect(normalized.selectedAngle).toBe(normalized.alternativeAngles.find((a) => a.selected)?.angle);
    expect(() => assertValidEditorialDecision(invalid)).not.toThrow();
  });

  it('rejects fewer than 5 alternative angles', () => {
    expect(() =>
      editorialDirectorLlmOutputSchema.parse({
        ...sampleDirectorOutput,
        alternativeAngles: sampleAlternativeAngles.slice(0, 3),
      }),
    ).toThrow();
  });
});

describe('editorial-planner schema', () => {
  it('validates narrative output with story structure', () => {
    const output = editorialPlannerLlmOutputSchema.parse({
      editorialTitle: 'O que muda na estratégia de pit stop',
      titleSupportLevel: 'EXPLICIT',
      summary: 'Carrossel educativo sobre impacto regulatório',
      objective: 'Ensinar trade-off estratégico',
      narrative: 'Arco: pergunta → mecanismo → insight',
      storyStructure: {
        opening: 'Gancho com pergunta técnica',
        conflict: 'Regra vs estratégia das equipes',
        development: 'Explica mecanismo de desgaste e paradas',
        revelation: 'Pit crew rápido vira vantagem',
        conclusion: 'O que observar no próximo GP',
      },
      hook: 'Você entende por que essa regra muda a corrida?',
      hookSupportLevel: 'INFERRED',
      hookReasoning: 'Pergunta técnica que o leitor não sabe responder',
      whyNow: 'Próximo GP em duas semanas',
      conflict: 'Menos paradas vs regulamento',
      revelation: 'Velocidade do pit crew importa mais',
      keyLearning: 'Pit stop é estratégia',
      slideCount: 3,
      slides: [
        {
          index: 1,
          body: 'Hook slide',
          role: 'opening',
          evidenceLevel: 'INFERRED',
          claim: 'A regra muda a estratégia de pit stop',
          evidenceText: 'FIA bulletin on minimum stops',
          sourceUrl: 'https://www.formula1.com/en/latest/article/example.html',
          sourceLabel: 'formula1.com',
          supportLevel: 'INFERRED',
        },
        {
          index: 2,
          body: 'Development slide',
          role: 'development',
          evidenceLevel: 'EXPLICIT',
          claim: 'Pit stops are mandatory under the new rule',
          evidenceText: 'Regulation requires minimum pit stops',
          sourceUrl: 'https://www.formula1.com/en/latest/article/example.html',
          sourceLabel: 'formula1.com',
          supportLevel: 'EXPLICIT',
        },
        {
          index: 3,
          body: 'Conclusion slide',
          role: 'conclusion',
          evidenceLevel: 'CONCEPTUAL',
          claim: 'Watch pit crew speed at the next GP',
          evidenceText: 'Editorial framing',
          sourceUrl: 'https://www.formula1.com/en/latest/article/example.html',
          sourceLabel: 'formula1.com',
          supportLevel: 'CONCEPTUAL',
        },
      ],
      cta: 'Siga o Box Aberto',
      sources: [{ label: 'formula1.com' }],
      groundedClaimsUsed: [
        {
          claim: 'Pit stops are mandatory under the new rule',
          sourceType: 'FACT',
          sourceReference: 'Regulation requires minimum pit stops',
          confidence: 0.9,
          supportLevel: 'EXPLICIT',
        },
      ],
      confidence: 0.9,
    });

    expect(output.storyStructure.opening).toContain('Gancho');
    expect(output.hookReasoning).toBeTruthy();
  });
});

describe('art-director schema', () => {
  it('validates art direction output', () => {
    const output = artDirectorLlmOutputSchema.parse({
      slideArtDirections: [
        {
          slideIndex: 1,
          visualApproach: 'VERIFIED_MEDIA',
          shotType: 'Hero image',
          subject: 'Piloto',
          expression: 'confident',
          background: 'Formula 1 paddock',
          referenceImageRequired: true,
          referenceImageHint: 'Lewis Hamilton official photo',
          imagePrompt: 'Editorial photo of F1 driver in paddock, cinematic lighting',
        },
      ],
      confidence: 0.88,
    });

    expect(() => assertNoImageGeneration(output)).not.toThrow();
  });
});

describe('reference-based image generator', () => {
  it('generates final slides from creative packages with references', async () => {
    const storageRoot = await mkdtemp(join(tmpdir(), 'baos-image-gen-'));

    try {
      const agent = createImageGeneratorAgent({
        storageRoot,
        imageProvider: new FixtureImageProvider(),
      });

      const output = await agent.execute(
        {
          editorialPackageId: '11111111-1111-4111-8111-111111111111',
          creativePackages: [
            {
              editorialPackageId: '11111111-1111-4111-8111-111111111111',
              slideIndex: 1,
              slideText: 'Headline\nBody',
              slideRole: 'opening',
              narrativeContext: 'Russell wins',
              visualGoal: 'Premium editorial slide',
              requiredText: 'Headline',
              selectedSourceImages: [],
              presenterReferences: [],
              styleReferences: [],
              brandGuidelines: {
                palette: ['#0B1220'],
                typography: 'bold',
                logoPolicy: 'no fake logos',
                contrast: 'high',
              },
              layoutIntent: 'PRESENTER_LEFT_TEXT_RIGHT',
              prompt: 'Premium Box Aberto slide with required text Headline',
              negativePrompt: 'blurry text',
              referenceImagePaths: [],
              outputFormat: 'png',
              generationMode: 'GENERATE_FINAL_SLIDE',
              usePresenter: false,
              presenterId: null,
              presenterStrategy: {
                mode: 'NO_PRESENTER',
                reason: 'test',
                presenterId: null,
                expression: null,
                pose: null,
                placement: null,
                approximateSizePercent: 0,
              },
              availableAssets: [],
              editorialFrameBrief: 'Opening editorial frame',
              metadata: {},
            },
            {
              editorialPackageId: '11111111-1111-4111-8111-111111111111',
              slideIndex: 2,
              slideText: 'Infographic',
              slideRole: 'development',
              narrativeContext: 'Strategy',
              visualGoal: 'Editorial frame',
              requiredText: 'Strategy',
              selectedSourceImages: [],
              presenterReferences: [],
              styleReferences: [],
              brandGuidelines: {
                palette: ['#0B1220'],
                typography: 'bold',
                logoPolicy: 'no fake logos',
                contrast: 'high',
              },
              layoutIntent: 'EDITORIAL_FRAME',
              prompt: 'Art director editorial frame with photography',
              negativePrompt: 'blank canvas',
              referenceImagePaths: [],
              outputFormat: 'png',
              generationMode: 'GENERATE_FINAL_SLIDE',
              usePresenter: false,
              presenterId: null,
              presenterStrategy: {
                mode: 'COMMENTATOR_WINDOW',
                reason: 'explainer',
                presenterId: 'maya-tavares',
                expression: 'analytical',
                pose: 'explaining',
                placement: 'bottom-right',
                approximateSizePercent: 22,
              },
              availableAssets: [{ path: '/tmp/pit.jpg', role: 'news_source', label: 'pit' }],
              editorialFrameBrief: 'Explain strategic battle with photography',
              metadata: {},
            },
          ],
        },
        { organizationId: '22222222-2222-4222-8222-222222222222' as never },
      );

      expect(output.engine).toBe('creative-engine-v2');
      expect(output.generatedSlides).toHaveLength(2);
      expect(output.generatedSlides[0]?.status).toBe('GENERATED');
      expect(output.generatedSlides[0]?.localPath).toContain('/final/');
      expect(output.generatedSlides[1]?.status).toBe('GENERATED');
    } finally {
      await rm(storageRoot, { recursive: true, force: true });
    }
  });
});
