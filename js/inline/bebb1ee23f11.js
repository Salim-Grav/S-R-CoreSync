
        document.getElementById('btnExportCSV').addEventListener('click', () => {
            const csvContent = "data:text/csv;charset=utf-8," + 
                "Metric,Value,Period,Status\n" + 
                "ARR,€1783800.00,Annual,Active\n" + 
                "LTV:CAC,28.6x,Current,Healthy\n" + 
                "Enterprise Clients,42,MTD,Reconciled\n" + 
                "Concierge Resolution,94.8%,Daily,Automated\n";
            const encodedUri = encodeURI(csvContent);
            const link = document.createElement("a");
            link.setAttribute("href", encodedUri);
            link.setAttribute("download", "SR_CoreSync_Executive_KPI_Report_2026.csv");
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        });
    