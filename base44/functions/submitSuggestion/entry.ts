import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(() => null);
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const { title, description } = await req.json();
    const cleanTitle = String(title || '').trim();
    const cleanDescription = String(description || '').trim();

    if (cleanTitle.length < 5 || cleanDescription.length < 20) {
      return Response.json({ error: 'Please include a clear title and description.' }, { status: 400 });
    }

    const recent = await base44.asServiceRole.entities.SuggestionSubmission.filter({ user_email: user.email }, '-created_date', 10);
    const oneHourAgo = Date.now() - 60 * 60 * 1000;
    const recentCount = recent.filter((s) => new Date(s.created_date).getTime() > oneHourAgo).length;
    if (recentCount >= 5) return Response.json({ error: 'Please wait before submitting more suggestions.' }, { status: 429 });

    const duplicate = recent.find((s) => s.title?.toLowerCase() === cleanTitle.toLowerCase());
    if (duplicate) return Response.json({ error: 'You already submitted a suggestion with this title.' }, { status: 409 });

    const suggestion = await base44.entities.SuggestionSubmission.create({
      user_id: user.id,
      user_email: user.email,
      title: cleanTitle,
      description: cleanDescription,
      status: 'submitted',
      reward_status: 'not_eligible'
    });

    return Response.json({ success: true, suggestion });
  } catch (error) {
    console.error('submitSuggestion error:', error);
    return Response.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
});