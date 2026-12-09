from fastapi import APIRouter, Depends, Path
from sqlalchemy.orm import Session
from api.dependencies import get_db,get_current_user
from pyspark.ml.regression import LinearRegression, RandomForestRegressor
from api.models.users import USERS
from pyspark.sql import SparkSession
from pyspark.ml import PipelineModel
from pyspark.sql.functions import desc
import sys
from pathlib import Path
from pyspark.ml import PipelineModel
router = APIRouter()
spark= SparkSession.builder.appName("initialize_spark").getOrCreate()

#db: Session = Depends(get_db),current_user: USERS = Depends(get_current_user) 
@router.post("/predict")
async def make_prediction(current_user: USERS = Depends(get_current_user)):
    print(current_user)
    PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
    model_path = PROJECT_ROOT / "ml" / "saved_model" / "Linear_Regression_ElasticNet_pipeline"
    try:
        model = PipelineModel.load(str(model_path))
        silver_path = "data/silver/binance_silver.parquet"
        df = spark.read.parquet(silver_path)
        data = df.orderBy(desc('open_time_ts')).limit(1)
        
        # Récupérer les données de la dernière minute
        row = data.select('close_price', 'open_time_ts').collect()[0]
        current_price = float(row['close_price'])
        timestamp = str(row['open_time_ts'])
        
        # Prédiction du modèle
        pred_df = model.transform(data)
        result = float(pred_df.select('prediction').collect()[0][0])
        
        # Calcul de la variation et du signal de trading
        variation_dollar = round(result - current_price, 2)
        variation_pct = round(((result - current_price) / current_price) * 100, 2)
        
        if variation_dollar > 0:
            signal = "BUY"
        elif variation_dollar < 0:
            signal = "SELL"
        else:
            signal = "NEUTRAL"
            
        return {
            "status": "success",
            "current_price": current_price,
            "prediction": result,
            "variation_dollar": variation_dollar,
            "variation_pct": variation_pct,
            "signal": signal,
            "timestamp": timestamp
        }
    except Exception as e:
        print(f"Erreur lors de la prédiction : {e}")
        return {"status": "error", "detail": str(e)}