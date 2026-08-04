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

user_problem_statement: "Test the Sapiens app - Questions page (/questoes) and Admin Behavior Import (/admin/behavior)"

frontend:
  - task: "Questions Page - Question Card Display"
    implemented: true
    working: true
    file: "/app/frontend/src/pages/Practice.jsx"
    stuck_count: 0
    priority: "high"
    needs_retesting: false
    status_history:
        - working: true
          agent: "testing"
          comment: "Question card loads correctly with enunciado, 5 alternatives (A-E), and all data-testids present. Counter shows 18 questions available. Banca/disciplina chips visible (INEP, 2021, Matemática)."

  - task: "Questions Page - Answer Feedback System"
    implemented: true
    working: true
    file: "/app/frontend/src/pages/Practice.jsx"
    stuck_count: 0
    priority: "high"
    needs_retesting: false
    status_history:
        - working: true
          agent: "testing"
          comment: "Feedback system works correctly. Green 'Correto!' box appears for correct answers. Red 'Incorreto' box appears for wrong answers with correct letter displayed and explanation text (data-testid='practice-explicacao'). Tested both correct and incorrect answer flows."

  - task: "Questions Page - Step-by-Step Resolution Toggle"
    implemented: true
    working: true
    file: "/app/frontend/src/pages/Practice.jsx"
    stuck_count: 0
    priority: "medium"
    needs_retesting: false
    status_history:
        - working: true
          agent: "testing"
          comment: "Toggle button 'Ver resolução passo a passo' (data-testid='practice-toggle-resolucao') is present and clickable. Expands step-by-step content when available."

  - task: "Questions Page - Navigation Controls"
    implemented: true
    working: true
    file: "/app/frontend/src/pages/Practice.jsx"
    stuck_count: 0
    priority: "high"
    needs_retesting: false
    status_history:
        - working: true
          agent: "testing"
          comment: "'Próxima' button (data-testid='practice-next') advances to next question correctly. State resets properly (feedback cleared, new question displayed). Navigation works as expected."

  - task: "Admin Behavior Import - Page Layout"
    implemented: true
    working: true
    file: "/app/frontend/src/pages/AdminBehavior.jsx"
    stuck_count: 0
    priority: "high"
    needs_retesting: false
    status_history:
        - working: true
          agent: "testing"
          comment: "Page title 'Behavior dos estudantes' displays correctly (data-testid='behavior-title'). Import textarea present (data-testid='behavior-textarea'). 'Usar exemplo' button (data-testid='behavior-sample') fills textarea with 596 characters of sample JSON."

  - task: "Admin Behavior Import - Import Functionality"
    implemented: true
    working: true
    file: "/app/frontend/src/pages/AdminBehavior.jsx"
    stuck_count: 0
    priority: "high"
    needs_retesting: false
    status_history:
        - working: true
          agent: "testing"
          comment: "Import button (data-testid='behavior-import-btn') successfully imports behavior data to Firestore. Success toast appears with 'importado' message. Students list refreshes automatically showing 'aluno_123' with '1 evento' count."

  - task: "Admin Behavior Import - Student Row Expansion"
    implemented: true
    working: true
    file: "/app/frontend/src/pages/AdminBehavior.jsx"
    stuck_count: 0
    priority: "medium"
    needs_retesting: false
    status_history:
        - working: true
          agent: "testing"
          comment: "Student row (data-testid='student-row-aluno_123') expands correctly when clicked. Behavior JSON is displayed in a formatted pre element (762 characters). Events count and timestamp visible."

metadata:
  created_by: "testing_agent"
  version: "1.0"
  test_sequence: 1
  run_ui: true

test_plan:
  current_focus:
    - "All tasks tested and verified"
  stuck_tasks: []
  test_all: true
  test_priority: "high_first"

agent_communication:
    - agent: "testing"
      message: "Initial testing complete. All features tested successfully. Questions page (/questoes) displays 18 questions with proper feedback, explanations, and navigation. Admin behavior import (/admin/behavior) successfully imports sample data and displays student events. No network errors or console errors detected. All data-testids are correctly implemented."