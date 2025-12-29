'use server';

/**
 * @fileOverview AI-powered session recommendation flow.
 *
 * - recommendSessionTimes - Recommends optimal session times for a course based on historical data.
 * - SessionRecommendationInput - The input type for the recommendSessionTimes function.
 * - SessionRecommendationOutput - The return type for the recommendSessionTimes function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SessionRecommendationInputSchema = z.object({
  courseName: z.string().describe('The name of the course.'),
  department: z.string().describe('The department offering the course.'),
  resourceType: z.enum(['class', 'lab']).describe('The type of resource needed (class or lab).'),
  pastSessionsData: z.string().describe('Data on past sessions, including attendance and utilization.'),
});
export type SessionRecommendationInput = z.infer<typeof SessionRecommendationInputSchema>;

const SessionRecommendationOutputSchema = z.object({
  recommendedTimes: z.string().describe('Recommended session times, including start and end times.'),
  rationale: z.string().describe('Explanation of why these times are recommended.'),
});
export type SessionRecommendationOutput = z.infer<typeof SessionRecommendationOutputSchema>;

export async function recommendSessionTimes(input: SessionRecommendationInput): Promise<SessionRecommendationOutput> {
  return recommendSessionTimesFlow(input);
}

const prompt = ai.definePrompt({
  name: 'sessionRecommendationPrompt',
  input: {schema: SessionRecommendationInputSchema},
  output: {schema: SessionRecommendationOutputSchema},
  prompt: `You are an AI assistant that recommends optimal session times for university courses.

  Based on the course name: {{{courseName}}}, department: {{{department}}}, resource type: {{{resourceType}}}, and the following data on past sessions:
  {{#if pastSessionsData}}
  {{pastSessionsData}}
  {{else}}
  No data on past sessions available.
  {{/if}}

  Recommend optimal session times (start and end times) and explain your reasoning.`,
});

const recommendSessionTimesFlow = ai.defineFlow(
  {
    name: 'recommendSessionTimesFlow',
    inputSchema: SessionRecommendationInputSchema,
    outputSchema: SessionRecommendationOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
