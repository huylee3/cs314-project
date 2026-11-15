```text
██╗  ██╗██╗
██║  ██║██║
███████║██║
██╔══██║██║
██║  ██║██║
╚═╝  ╚═╝╚═╝
```

kycarl2 11-14-26
  - added basic html, js, js test, and sql files with structure as potential solution for project
      - scripts folder -> sql used to build tables and populate with data for a local db
      - src folder -> where files that feed main app live. main.js is collector of functions in other .js files here
      - tests folder -> where test files live
      - index.html in main folder for the app

  - I did not include css for styling. We may not need it though, we can use inline styling since page just needs to be functional and not "pretty".

  - I downloaded node.js and used vscode for this and downloaded the "web preview" extension to enable seeing live updates to app page as developing. after installing this extension one can pick the preview button at the top of the code window to see a preview in a split window.

![screen capture of code and preview split view](web-preview.png)

  - running "node --test" from command line will run the test suite and provide a status

![screen capture of sample test output](test-preview.png)

Kalab 11-15-26

  - Updated the home page with Manager and Provider login options.
  - Added login pages for both roles

  Notes:
  - Login pages currently provide the interface onl authentication is not connected yet.
