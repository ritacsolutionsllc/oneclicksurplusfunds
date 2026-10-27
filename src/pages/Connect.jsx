import React, { useState } from "react";
import { Bot, Copy, Check, ExternalLink, RefreshCw, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const APP_NAME = "OneClick Surplus Funds";

function useServerUrl() {
  const [url] = useState(() => new URL("/api/mcp", window.location.origin).toString());
  return url;
}

function CopyButton({ value }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // fallback: select the text node
    }
  };
  return (
    <Button variant="outline" size="sm" onClick={copy} className="shrink-0">
      {copied ? <Check className="w-3.5 h-3.5 mr-1.5" /> : <Copy className="w-3.5 h-3.5 mr-1.5" />}
      {copied ? "Copied" : "Copy"}
    </Button>
  );
}

function Step({ n, children }) {
  return (
    <li className="flex gap-3">
      <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/15 text-primary text-xs font-semibold flex items-center justify-center mt-0.5">
        {n}
      </span>
      <span className="text-sm leading-relaxed text-muted-foreground">{children}</span>
    </li>
  );
}

export default function Connect() {
  const serverUrl = useServerUrl();
  const claudeUrl = `https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=${encodeURIComponent(APP_NAME)}&connectorUrl=${encodeURIComponent(serverUrl)}`;

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-3xl mx-auto px-6 lg:px-8 py-12 lg:py-16">
        {/* Header */}
        <div className="mb-8">
          <div className="inline-flex items-center gap-2 text-[11px] tracking-[0.24em] uppercase text-primary mb-3">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-primary animate-pulse-soft" />
            MCP Integration
          </div>
          <h1 className="font-display text-3xl lg:text-4xl text-foreground mb-3">
            Connect an AI Assistant
          </h1>
          <p className="text-muted-foreground text-lg leading-relaxed">
            Point Claude, ChatGPT, Cursor, or any MCP-compatible client at {APP_NAME} so your
            assistant can search leads, read claims, and take actions on your behalf.
          </p>
        </div>

        {/* Server URL card */}
        <Card className="mb-8">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Bot className="w-4 h-4" /> MCP Server URL
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <code className="flex-1 px-3 py-2.5 rounded-md bg-muted font-mono text-sm text-foreground break-all select-all">
                {serverUrl}
              </code>
              <CopyButton value={serverUrl} />
            </div>
            <p className="text-xs text-muted-foreground mt-3">
              This URL is unique to {APP_NAME}. Each AI client connects to it as a
              streamable HTTP MCP server.
            </p>
          </CardContent>
        </Card>

        {/* Client tabs */}
        <Tabs defaultValue="claude" className="mb-8">
          <TabsList className="grid grid-cols-4 w-full">
            <TabsTrigger value="claude">Claude</TabsTrigger>
            <TabsTrigger value="chatgpt">ChatGPT</TabsTrigger>
            <TabsTrigger value="cursor">Cursor</TabsTrigger>
            <TabsTrigger value="others">Others</TabsTrigger>
          </TabsList>

          {/* Claude */}
          <TabsContent value="claude">
            <Card>
              <CardContent className="pt-6">
                <ol className="space-y-4">
                  <Step n={1}>
                    Click the button below to open Claude's custom-connector form, pre-filled
                    with this server's name and URL.
                  </Step>
                  <Step n={2}>
                    If the URL field is empty, paste the MCP Server URL above into it.
                  </Step>
                  <Step n={3}>Click <strong>Add</strong> to save the connector.</Step>
                  <Step n={4}>
                    On first use, Claude opens our consent page — sign in with your{" "}
                    {APP_NAME} account and approve. The assistant always acts as you.
                  </Step>
                </ol>
                <Button asChild className="mt-6">
                  <a href={claudeUrl} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="w-4 h-4 mr-1.5" /> Add to Claude
                  </a>
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ChatGPT */}
          <TabsContent value="chatgpt">
            <Card>
              <CardContent className="pt-6">
                <ol className="space-y-4">
                  <Step n={1}>
                    In the <strong>ChatGPT desktop app</strong>, open <strong>Settings →
                    Plugins</strong>, then open the <strong>MCPs</strong> tab and click{" "}
                    <strong>Add server</strong>. (On the ChatGPT web app, use{" "}
                    <strong>Developer mode</strong> instead.)
                  </Step>
                  <Step n={2}>
                    Give the server a name (e.g. {APP_NAME}), set <strong>Type</strong> to{" "}
                    <strong>Streamable HTTP</strong>, and paste the MCP Server URL above.
                  </Step>
                  <Step n={3}>Click <strong>Save</strong>, then <strong>Restart</strong> and enable the server.</Step>
                  <Step n={4}>
                    On first use, ChatGPT opens our consent page — sign in with your{" "}
                    {APP_NAME} account and approve. The assistant always acts as you.
                  </Step>
                </ol>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Cursor */}
          <TabsContent value="cursor">
            <Card>
              <CardContent className="pt-6">
                <ol className="space-y-4">
                  <Step n={1}>
                    Open <strong>Customize → MCPs</strong> tab, then click{" "}
                    <strong>New MCP Server</strong>. This opens your <code>mcp.json</code> file.
                  </Step>
                  <Step n={2}>
                    Add an entry whose <code>url</code> is the MCP Server URL above, for example:
                  </Step>
                  <li className="ml-9">
                    <code className="block px-4 py-3 rounded-md bg-muted font-mono text-xs text-foreground overflow-x-auto">
{`{
  "mcpServers": {
    "oneclick": {
      "url": "${serverUrl}"
    }
  }
}`}
                    </code>
                  </li>
                  <Step n={3}>Save the file and toggle the server on.</Step>
                  <Step n={4}>
                    On first use, Cursor opens our consent page — sign in with your{" "}
                    {APP_NAME} account and approve. The assistant always acts as you.
                  </Step>
                </ol>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Others */}
          <TabsContent value="others">
            <Card>
              <CardContent className="pt-6">
                <ol className="space-y-4">
                  <Step n={1}>
                    Copy the MCP Server URL above.
                  </Step>
                  <Step n={2}>
                    In your AI client, add a new <strong>Streamable HTTP</strong> MCP server.
                    Give it a name and paste the URL — that's all most clients need.
                  </Step>
                  <Step n={3}>Save, then reload or restart the client so it picks up the server.</Step>
                  <Step n={4}>
                    On first use, your client opens our consent page — sign in with your{" "}
                    {APP_NAME} account and approve. The assistant always acts as you.
                  </Step>
                </ol>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Notes */}
        <div className="space-y-3">
          <div className="flex items-start gap-3 p-4 rounded-lg bg-muted/50">
            <ShieldCheck className="w-5 h-5 text-primary shrink-0 mt-0.5" />
            <p className="text-sm text-muted-foreground">
              <strong className="text-foreground">OAuth sign-in required.</strong> This server
              is gated by your {APP_NAME} account. The assistant can only access the leads,
              claims, and data your app permissions allow — it never sees other users' data.
            </p>
          </div>
          <div className="flex items-start gap-3 p-4 rounded-lg bg-muted/50">
            <RefreshCw className="w-5 h-5 text-primary shrink-0 mt-0.5" />
            <p className="text-sm text-muted-foreground">
              <strong className="text-foreground">Refresh after changes.</strong> Assistants
              cache the tool list. If we add or update tools, refresh the connector in your
              client so it picks up the latest capabilities.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}