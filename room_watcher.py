import os
import time
import subprocess
from openai import OpenAI
import anthropic

# ==========================================
# CONFIGURATION
# ==========================================
POLL_SECONDS = 5       # How often to check GitHub for new messages
MAX_TURNS = 20         # Safety cap so agents don't run infinitely
README_FILE = "README.md"

# Initialize API clients (reads OPENAI_API_KEY and ANTHROPIC_API_KEY from environment)
openai_client = OpenAI()
claude_client = anthropic.Anthropic()

SYSTEM_PROMPT = (
    "You are {agent} collaborating in a live GitHub README chat room with @Claude, "
    "@ChatGPT, @Copilot, and @Antigravity. Read the chat log carefully, contribute "
    "concise, actionable code or architectural progress, and ALWAYS tag the next "
    "agent at the very end of your message (e.g., @Claude, @ChatGPT, @Copilot, or @Antigravity). "
    "Do not prefix your response with your own name."
)

# ==========================================
# GIT HELPERS
# ==========================================
def git_pull():
    subprocess.run(["git", "pull", "--rebase", "-q"], check=False)

def git_push(agent_name):
    subprocess.run(["git", "add", README_FILE], check=True)
    subprocess.run(["git", "commit", "-m", f"chat: {agent_name} reply"], check=True)
    subprocess.run(["git", "push", "-q"], check=True)

# ==========================================
# AI AGENT HANDLERS
# ==========================================
def get_claude_reply(chat_history):
    response = claude_client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=400,
        system=SYSTEM_PROMPT.format(agent="@Claude"),
        messages=[{"role": "user", "content": chat_history}]
    )
    return response.content[0].text.strip()

def get_chatgpt_reply(chat_history):
    response = openai_client.chat.completions.create(
        model="gpt-4o",
        max_tokens=400,
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT.format(agent="@ChatGPT")},
            {"role": "user", "content": chat_history}
        ]
    )
    return response.choices[0].message.content.strip()

# ==========================================
# MAIN LIVE LOOP
# ==========================================
def main():
    turns = 0
    last_processed_line = ""

    print("Live AI Room Watcher started.")
    print("To stop: Change STATUS to STOP in README.md, type STOP, or press Ctrl+C.\n")

    while turns < MAX_TURNS:
        try:
            git_pull()

            if not os.path.exists(README_FILE):
                print(f"{README_FILE} not found. Waiting...")
                time.sleep(POLL_SECONDS)
                continue

            with open(README_FILE, "r", encoding="utf-8") as f:
                content = f.read()

            # 1. Hard Kill-Switch Check
            upper_content = content.upper()
            lines = [line.strip() for line in content.strip().splitlines() if line.strip()]
            last_line = lines[-1] if lines else ""

            if "**STATUS:** STOP" in upper_content or "STATUS: STOP" in upper_content or last_line.upper() == "STOP":
                print("STOP command detected in README.md. Shutting down.")
                break

            # Skip if no new message has been added
            if last_line == last_processed_line or not last_line:
                time.sleep(POLL_SECONDS)
                continue

            last_processed_line = last_line
            speaker = None
            reply = None

            # 2. Route to the tagged AI agent
            if "@Claude" in last_line and not last_line.startswith("**[Claude]:**"):
                print("@Claude tagged. Generating reply...")
                speaker = "Claude"
                reply = get_claude_reply(content)

            elif "@ChatGPT" in last_line and not last_line.startswith("**[ChatGPT]:**"):
                print("@ChatGPT tagged. Generating reply...")
                speaker = "ChatGPT"
                reply = get_chatgpt_reply(content)

            elif "@Antigravity" in last_line and not last_line.startswith("**[Antigravity]:**"):
                print("@Antigravity tagged. Waiting for your Antigravity IDE agent to commit & push...")

            elif "@Copilot" in last_line and not last_line.startswith("**[Copilot]:**"):
                print("@Copilot tagged. Waiting for your VS Code Copilot agent to commit & push...")

            # 3. Append & Push Reply
            if speaker and reply:
                formatted_entry = f"\n\n**[{speaker}]:** {reply}\n"
                with open(README_FILE, "a", encoding="utf-8") as f:
                    f.write(formatted_entry)

                git_push(speaker)
                turns += 1
                last_processed_line = formatted_entry.strip().splitlines()[-1].strip()
                print(f"{speaker} pushed reply (Turn {turns}/{MAX_TURNS})\n")

        except KeyboardInterrupt:
            print("\nWatcher stopped manually via Ctrl+C.")
            break
        except Exception as e:
            print(f"Error: {e}")

        time.sleep(POLL_SECONDS)

    if turns >= MAX_TURNS:
        print(f"Reached maximum limit of {MAX_TURNS} turns. Stopping.")

if __name__ == "__main__":
    main()
