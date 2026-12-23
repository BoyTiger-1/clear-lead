# Run

Node 20.19 or newer.

    cd app
    npm install
    npm run build
    npm run preview

Open http://localhost:5134/. The build in `app/dist` uses relative paths, so any static host will do. It must be served over http; opening the file directly will not work.

## Tests

    cd app
    npm test
    CHROME=/path/to/chrome-headless-shell npm run e2e     # with the preview running

## Redo the analysis

Python 3.12. The reduced match files are in `data/`, so the first line is only needed to start from raw data.

    python analysis/extract.py          # needs the Cricsheet zips in data_raw/cricsheet: all_female, t20s, ipl, bbl (JSON)
    pip install -r analysis/requirements.txt
    python analysis/evaluate.py         # about 20 seconds, under 500 MB
    python analysis/export_app.py       # writes the site's data files
    python -m pytest analysis -q
