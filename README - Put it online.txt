Terrain Editor - putting it online (one time, about 10 minutes)

What is in this folder
  index.html            the newest builder (this is the page your link opens)
  versions\             the previous 5 builds (Help > Version History opens them)
  library\              the Community shelf (objects anyone can insert from the Object Repository)
  Update Community Shelf.bat   rebuilds library\index.json after you add .tobj files
  version.json          tells the Refresh button which build is newest
  icon.ico              the desktop icon
  Install Desktop Shortcut.bat   makes the desktop icon and a "Terrain Editor Saves" folder

OPTION A - GitHub Pages (free, permanent link, best for updating)
  1. Make a free account at github.com and click New repository.
     Name it terrain-editor, set it to Public, tick "Add a README", Create.
  2. In the repository click Add file > Upload files. Drag in everything from THIS
     folder (index.html and the versions folder at least), then Commit changes.
  3. Go to Settings > Pages. Under Branch pick main and / (root), Save.
  4. After a minute your link appears at the top of that page. It looks like
     https://YOURNAME.github.io/terrain-editor/

OPTION B - Netlify (quickest, but make an account or the link expires)
  1. Go to app.netlify.com/drop and drag this whole folder onto the page.
  2. Sign up (free) when it asks so the site and its link stay permanent.

Desktop shortcut (Windows)
  Double-click "Install Desktop Shortcut.bat", paste your link when asked.
  You get a "Terrain Editor" icon on the Desktop that opens the newest version,
  plus a "Terrain Editor Saves" folder. Use File > Choose Save Folder in the builder and pick it.
  (If Windows SmartScreen warns about the .bat, choose More info > Run anyway.
   It only creates the shortcut, copies the icon and makes the folder.)

When a new build arrives
  Upload the new index.html, version.json and the versions folder over the old ones (same steps as
  step 2). The desktop icon keeps working because the link never changes.

Notes
  - Use Chrome or Edge. Save folders need them.
  - Your saved projects are normal files in your Terrain Editor Saves folder. They are not
    on the website, so updating the site never touches them.
  - Older builds may not open projects saved by newer ones, so keep Save As copies
    before trying an old build.

Community shelf (Object Repository > Community tab)
  Creators save an object in the app (Object Repository > Save selection), tick
  "Also download a file to share", and send you the .tobj file.
  To publish one: put the .tobj file in the library folder, double-click
  "Update Community Shelf.bat" (it rebuilds library\index.json), then upload the
  library folder to GitHub like any other update. Remove an object by deleting its
  file and running the .bat again.
  You can also just send me the .tobj files and I will add them for you.
