import { NextResponse } from 'next/server';
import { getAssistantResponse } from '../getModelResponse';

export async function POST(req: Request) {
   try {
    const body = await req.json();
    console.log('Request body:', body);
   const { prompt } = body;
    const assistantId = 'asst_7pXSNmo03bxYyiZ77pirkOC2';

    if (!prompt) { 
      console.error('❌ Missing prompt in request body');
      return NextResponse.json({ error: 'Missing prompt in request body' }, { status: 400 });
    }

    const raw = await getAssistantResponse(prompt, assistantId);

    if (!raw) {
      console.log('No response from assistant');
      return NextResponse.json({ error: 'No response from assistant' }, { status: 500 });
    }

    console.log('Raw assistant response:', raw);

          const titleAndDescription = extractJsonFromRaw(raw);

          if (!titleAndDescription) {
            console.log('Failed to extract title and description from raw response');
            return NextResponse.json({ error: 'Failed to extract title and description from response' }, { status: 500 });
          }
        console.log('Extracted titleAndDescription:', titleAndDescription);
    
        return NextResponse.json(titleAndDescription);


  } catch (error: any) {
    console.error('API route error:', error.message || error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }

}

function extractJsonFromRaw(raw: string): any[] | null {
  try {
    const startIndex = raw.indexOf('{');
    const endIndex = raw.lastIndexOf('}') + 1;

    if (startIndex === -1 || endIndex === -1) return null;

    const jsonText = raw.slice(startIndex, endIndex);
    return JSON.parse(jsonText);
  } catch (error) {
    console.error('❌ Failed to parse JSON from raw string:', error);
    return null;
  }
}
// This function extracts a JSON array from the raw response string.