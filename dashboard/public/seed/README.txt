Sample data for development. These files are loaded into the browser the first time the app opens.
Edit them freely. Date tokens keep the sample data fresh every day:
  {{day:-3}}        the date 3 working days ago (Fridays skipped; clinic is closed)   {{day:0}} = today
  {{ymd:-3}}        same date as yymmdd (used inside token numbers)
  {{at:-3@10:30}}   timestamp for 10:30 Dhaka time on that day
  {{ago:5h}}        timestamp 5 hours ago
To reload after editing: Dashboard > Data > "Load sample data". To start empty: "Clear all data".
