#====================================================================================================
# START - Testing Protocol - DO NOT EDIT OR REMOVE THIS SECTION
#====================================================================================================

# THIS SECTION CONTAINS CRITICAL TESTING INSTRUCTIONS FOR BOTH AGENTS
# BOTH MAIN_AGENT AND TESTING_AGENT MUST PRESERVE THIS ENTIRE BLOCK

# Communication Protocol:
# If the `testing_agent` is available, main agent should delegate all testing tasks to it.
#
# You have access to a file called `test_result.md`. This file contains the complete testing state
# and history, and is the primary means of communication between main and the testing agent.
#
# Main and testing agents must follow this exact format to maintain testing data. 
# The testing data must be entered in yaml format Below is the data structure:
# 
## user_problem_statement: {problem_statement}
## backend:
##   - task: "Task name"
##     implemented: true
##     working: true  # or false or "NA"
##     file: "file_path.py"
##     stuck_count: 0
##     priority: "high"  # or "medium" or "low"
##     needs_retesting: false
##     status_history:
##         -working: true  # or false or "NA"
##         -agent: "main"  # or "testing" or "user"
##         -comment: "Detailed comment about status"
##
## frontend:
##   - task: "Task name"
##     implemented: true
##     working: true  # or false or "NA"
##     file: "file_path.js"
##     stuck_count: 0
##     priority: "high"  # or "medium" or "low"
##     needs_retesting: false
##     status_history:
##         -working: true  # or false or "NA"
##         -agent: "main"  # or "testing" or "user"
##         -comment: "Detailed comment about status"
##
## metadata:
##   created_by: "main_agent"
##   version: "1.0"
##   test_sequence: 0
##   run_ui: false
##
## test_plan:
##   current_focus:
##     - "Task name 1"
##     - "Task name 2"
##   stuck_tasks:
##     - "Task name with persistent issues"
##   test_all: false
##   test_priority: "high_first"  # or "sequential" or "stuck_first"
##
## agent_communication:
##     -agent: "main"  # or "testing" or "user"
##     -message: "Communication message between agents"

# Protocol Guidelines for Main agent
#
# 1. Update Test Result File Before Testing:
#    - Main agent must always update the `test_result.md` file before calling the testing agent
#    - Add implementation details to the status_history
#    - Set `needs_retesting` to true for tasks that need testing
#    - Update the `test_plan` section to guide testing priorities
#    - Add a message to `agent_communication` explaining what you've done
#
# 2. Incorporate User Feedback:
#    - When a user provides feedback that something is or isn't working, add this information to the relevant task's status_history
#    - Update the working status based on user feedback
#    - If a user reports an issue with a task that was marked as working, increment the stuck_count
#    - Whenever user reports issue in the app, if we have testing agent and task_result.md file so find the appropriate task for that and append in status_history of that task to contain the user concern and problem as well 
#
# 3. Track Stuck Tasks:
#    - Monitor which tasks have high stuck_count values or where you are fixing same issue again and again, analyze that when you read task_result.md
#    - For persistent issues, use websearch tool to find solutions
#    - Pay special attention to tasks in the stuck_tasks list
#    - When you fix an issue with a stuck task, don't reset the stuck_count until the testing agent confirms it's working
#
# 4. Provide Context to Testing Agent:
#    - When calling the testing agent, provide clear instructions about:
#      - Which tasks need testing (reference the test_plan)
#      - Any authentication details or configuration needed
#      - Specific test scenarios to focus on
#      - Any known issues or edge cases to verify
#
# 5. Call the testing agent with specific instructions referring to test_result.md
#
# IMPORTANT: Main agent must ALWAYS update test_result.md BEFORE calling the testing agent, as it relies on this file to understand what to test next.

#====================================================================================================
# END - Testing Protocol - DO NOT EDIT OR REMOVE THIS SECTION
#====================================================================================================



#====================================================================================================
# Testing Data - Main Agent and testing sub agent both should log testing data below this section
#====================================================================================================

user_problem_statement: "Build a UK voice accountant app called TaxWhisper with mobile-first UI, Supabase backend, ElevenLabs voice, and Companies House API integration. Features include company search onboarding, VAT stagger group selection, and tax deadline tracking."

backend:
  - task: "Supabase Edge Function - search-companies (two-step fetch)"
    implemented: true
    working: "NA"
    file: "supabase/functions/search-companies/index.ts"
    stuck_count: 0
    priority: "high"
    needs_retesting: true
    status_history:
      - working: "NA"
        agent: "main"
        comment: "Edge function handles both search by name (query) and fetch by company_number. Returns full company profile with SIC codes, incorporation date, accounts due dates."

  - task: "Supabase Edge Function - tax-whisper (AI chat)"
    implemented: true
    working: "NA"
    file: "supabase/functions/tax-whisper/index.ts"
    stuck_count: 0
    priority: "medium"
    needs_retesting: true
    status_history:
      - working: "NA"
        agent: "main"
        comment: "AI chat function using Vertex AI. Fixed API call reference from 'ask-accountant' to 'tax-whisper' in frontend."

frontend:
  - task: "Splash Screen and Auth Pages"
    implemented: true
    working: true
    file: "frontend/src/components/SplashScreen.jsx, AuthPage.jsx"
    stuck_count: 0
    priority: "high"
    needs_retesting: false
    status_history:
      - working: true
        agent: "main"
        comment: "Splash screen with Get Started button, Auth page with Sign In/Sign Up tabs, password visibility toggle working."

  - task: "Onboarding Wizard - Company Search (Step 1)"
    implemented: true
    working: "NA"
    file: "frontend/src/components/OnboardingWizard.jsx"
    stuck_count: 0
    priority: "high"
    needs_retesting: true
    status_history:
      - working: "NA"
        agent: "main"
        comment: "Company search calls search-companies Edge Function. Results displayed with company name, number, status."

  - task: "Onboarding Wizard - Company Confirmation (Step 2)"
    implemented: true
    working: "NA"
    file: "frontend/src/components/OnboardingWizard.jsx"
    stuck_count: 0
    priority: "high"
    needs_retesting: true
    status_history:
      - working: "NA"
        agent: "main"
        comment: "Displays full company profile including SIC codes, incorporation date, accounts due dates from two-step fetch."

  - task: "Onboarding Wizard - VAT Stagger Group Dropdown (Step 3)"
    implemented: true
    working: "NA"
    file: "frontend/src/components/OnboardingWizard.jsx"
    stuck_count: 0
    priority: "high"
    needs_retesting: true
    status_history:
      - working: "NA"
        agent: "main"
        comment: "Conditional VAT stagger group dropdown appears when VAT Registered toggle is ON. Validation added - cannot complete without selecting stagger group if VAT registered. Saves vat_stagger_group to profile."

  - task: "Main App - Chat Tab"
    implemented: true
    working: "NA"
    file: "frontend/src/components/tabs/ChatTab.jsx"
    stuck_count: 0
    priority: "medium"
    needs_retesting: true
    status_history:
      - working: "NA"
        agent: "main"
        comment: "Chat interface with ElevenLabs voice support and text input fallback. Calls tax-whisper Edge Function."
      - working: "NA"
        agent: "main"
        comment: "Implemented Ruixen-styled prompt box with dark theme, transform options (Summarize, Correct Grammar, Compress), auto-resize textarea. Updated to teal gradient theme. Voice and file upload integrated into prompt box."

  - task: "Main App - Dock Navigation"
    implemented: true
    working: true
    file: "frontend/src/components/ui/dock.jsx, frontend/src/components/MainApp.jsx"
    stuck_count: 0
    priority: "high"
    needs_retesting: true
    status_history:
      - working: false
        agent: "main"
        comment: "Initial dock.jsx had useRef initialization error causing blank page"
      - working: true
        agent: "main"
        comment: "Fixed dock.jsx with corrected useRef pattern, installed framer-motion, updated MainApp.jsx to use new Dock API. App loads correctly with teal gradient theme visible on landing page."

  - task: "Main App - Deadlines Tab"
    implemented: true
    working: "NA"
    file: "frontend/src/components/tabs/DeadlinesTab.jsx"
    stuck_count: 0
    priority: "medium"
    needs_retesting: true
    status_history:
      - working: "NA"
        agent: "main"
        comment: "Displays tax deadlines from Supabase. Filter tabs for All/Upcoming/Past. Color-coded badges based on days until due."

  - task: "Main App - Profile Tab"
    implemented: true
    working: "NA"
    file: "frontend/src/components/tabs/ProfileTab.jsx"
    stuck_count: 0
    priority: "medium"
    needs_retesting: true
    status_history:
      - working: "NA"
        agent: "main"
        comment: "Displays user profile with company details, VAT status, VAT stagger group (if applicable), PAYE status. Sign out button."

  - task: "App Routing and Navigation"
    implemented: true
    working: true
    file: "frontend/src/App.js, MainApp.jsx"
    stuck_count: 0
    priority: "high"
    needs_retesting: false
    status_history:
      - working: true
        agent: "main"
        comment: "Protected routes - redirects to auth if not logged in, to onboarding if profile not created, to main app if onboarding complete. Bottom navigation in main app."

metadata:
  created_by: "main_agent"
  version: "1.0"
  test_sequence: 1
  run_ui: true

test_plan:
  current_focus:
    - "Main App - Dock Navigation"
    - "Main App - Chat Tab"
  stuck_tasks: []
  test_all: false
  test_priority: "high_first"

agent_communication:
  - agent: "main"
    message: "Fixed Edge Function reference (ask-accountant -> tax-whisper). Added VAT stagger group validation and storage. Added VAT period display in ProfileTab. All high-priority tasks are implemented. Please test the onboarding flow end-to-end including company search, confirmation with SIC codes/dates, and VAT stagger group selection. Supabase credentials are configured in frontend/.env.local."
  - agent: "main"
    message: "PRIORITY FIX: Fixed broken Dock navigation - installed framer-motion, replaced dock.jsx with corrected code, updated MainApp.jsx. Also implemented Ruixen-styled prompt box on ChatTab with dark theme, auto-resize textarea, and transform options. Please test: 1) App loads without errors 2) Dock navigation works (Chat, Deadlines, Voice, Profile tabs) 3) ChatTab displays new Ruixen input style 4) Send button and transform options visible. Auth required - test through sign-in flow."