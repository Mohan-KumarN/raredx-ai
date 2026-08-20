f = open("src/App.js", encoding="utf-8")
content = f.read()
f.close()

old_import = 'import { BrowserRouter as Router, Routes, Route } from "react-router-dom";'
new_import = 'import { BrowserRouter as Router, Routes, Route } from "react-router-dom";\nimport PrivateRoute from "./PrivateRoute";'
content = content.replace(old_import, new_import)

# Wrap all protected routes
pages = [
    "Dashboard","NewCase","Analysis","Review",
    "CaseHistory","Analytics","KnowledgeBase",
    "AgentsPage","Settings","Support"
]
for page in pages:
    old = f'path="/{page.lower().replace("agentspage","agents").replace("casehistory","history").replace("knowledgebase","kb").replace("newcase","new-case")}" element={{<{page} />}}'
    new = f'path="/{page.lower().replace("agentspage","agents").replace("casehistory","history").replace("knowledgebase","kb").replace("newcase","new-case")}" element={{<PrivateRoute><{page} /></PrivateRoute>}}'
    content = content.replace(old, new)

f2 = open("src/App.js", "w", encoding="utf-8")
f2.write(content)
f2.close()
print("App.js route guards added!")
print("PrivateRoute imported:", "PrivateRoute" in content)
