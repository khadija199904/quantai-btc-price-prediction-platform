from airflow.decorators import dag, task
import pendulum






@dag(
  schedule="@hourly",
  start_date=pendulum.datetime(2026, 1, 20, tz="UTC"),
  catchup=False,
  max_active_runs=1,
  tags=['crypto', 'btc']
)

def btc_dag():
    
    @task
    def data_injection_task():
        from ml.scripts.spark_session import spark
        from ml.scripts.bronze.data_injection import data_collection
        df = data_collection()  
        bronze_path = "data/bronze/binance_gold.parquet"
        df.write.mode("overwrite").parquet(bronze_path)
        return bronze_path
       
    @task
    def FE_Cleaning_task(bronze_path : str) :
        """
        Lit la zone Bronze, transforme les données et sauvegarde en zone Silver.
        """
        from ml.scripts.silver.clean_to_silver import clean_to_silver
        df_silver = clean_to_silver()
        path_silver = "data/silver/binance_silver.parquet"
        return path_silver

    @task
    def training_task(silver_path : str):
        from ml.scripts.spark_session import spark
        from ml.scripts.silver.prepare_ml import prepare_ml_data
        from ml.scripts.silver.training import train_evaluate_models
        df = spark.read.parquet(silver_path)

        # Préparation et entraînement
        train_data, test_data, assembler = prepare_ml_data(df)
        best_model = train_evaluate_models(train_data, test_data, assembler)
        return f"Meilleur modèle sauvegardé !"

    # Orchestration du flux (Pipeline)
    path_bronze = data_injection_task()
    path_silver = FE_Cleaning_task(path_bronze)
    training_task(path_silver)


btc_dag()

